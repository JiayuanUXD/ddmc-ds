import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { computeItemDigest } from '../src/digest.js'
import { localDate } from '../src/local-date.js'
import {
  checkPhase, decisionSchema, detectSeedDrift, itemSchema, latestDecisionsById, loadPending, matchIds, mergeItems,
  pruneDecidedDuplicates, resolveItems, savePending,
  type Decision, type DecisionFile, type PendingFile, type PendingItem,
} from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录。
const createdRoots: string[] = []
function mkTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'gov-'))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const item = (id: string, extra: Partial<PendingItem> = {}): PendingItem => ({
  id, phase: 0, kind: 'scale', title: id, summary: `${id} 的摘要`, ref: 'x', ...extra,
})
const emptyPending = (): PendingFile => ({ version: 1, items: [] })
const emptyDecisions = (): DecisionFile => ({ version: 1, decisions: [] })

describe('mergeItems', () => {
  it('追加新项、同 id 替换、已有决定且内容未变的跳过，按 id 排序', () => {
    const decisions = emptyDecisions()
    decisions.decisions.push({ ...item('scale.radius'), status: 'accepted', note: '', decidedAt: '2026-09-24' })
    const merged = mergeItems({ version: 1, items: [item('scale.spacing', { summary: '旧' })] }, decisions, [
      item('scale.spacing', { summary: '新' }),
      item('scale.color'),
      item('scale.radius'),
    ])
    expect(merged.file.items.map((i) => [i.id, i.summary])).toEqual([
      ['scale.color', 'scale.color 的摘要'],
      ['scale.spacing', '新'],
    ])
    expect(merged.reraised).toEqual([])
  })
  it('拒绝格式不对的 id', () => {
    expect(() => mergeItems(emptyPending(), emptyDecisions(), [item('坏的 id')])).toThrow()
  })
  it('拒绝格式不对的 digest（必须是 12 位十六进制）', () => {
    expect(() => mergeItems(emptyPending(), emptyDecisions(), [item('scale.color', { digest: '不是十六进制' })])).toThrow()
    expect(() => mergeItems(emptyPending(), emptyDecisions(), [item('scale.color', { digest: 'aaaaaaaaaaaa' })])).not.toThrow()
  })

  it('已决定的项若 digest 变化，重新提请确认并回到待确认列表；digest 相同则继续跳过', () => {
    const decisions: DecisionFile = {
      version: 1,
      decisions: [{ ...item('scale.spacing', { digest: 'aaaaaaaaaaaa' }), status: 'accepted', note: '', decidedAt: '2026-09-24' }],
    }
    const same = mergeItems(emptyPending(), decisions, [item('scale.spacing', { digest: 'aaaaaaaaaaaa', summary: '措辞变了但摘要没变' })])
    expect(same.file.items).toEqual([])
    expect(same.reraised).toEqual([])

    const changed = mergeItems(emptyPending(), decisions, [item('scale.spacing', { digest: 'bbbbbbbbbbbb', summary: '内容真的变了' })])
    expect(changed.file.items.map((i) => [i.id, i.summary, i.digest])).toEqual([['scale.spacing', '内容真的变了', 'bbbbbbbbbbbb']])
    expect(changed.reraised).toEqual(['scale.spacing'])
  })

  it('决定或新内容任一方没有 digest 时，视为内容未变，不重新提请', () => {
    const decisions: DecisionFile = {
      version: 1,
      decisions: [{ ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-24' }],
    }
    const merged = mergeItems(emptyPending(), decisions, [item('rules.snap', { kind: 'rule', summary: '换了措辞' })])
    expect(merged.file.items).toEqual([])
    expect(merged.reraised).toEqual([])
  })

  it('只看每个 id 最新（文件里最后）一条决定', () => {
    const decisions: DecisionFile = {
      version: 1,
      decisions: [
        { ...item('scale.spacing', { digest: 'aaaaaaaaaaaa' }), status: 'accepted', note: '', decidedAt: '2026-09-24' },
        { ...item('scale.spacing', { digest: 'bbbbbbbbbbbb' }), status: 'modified', note: '改了', decidedAt: '2026-09-25' },
      ],
    }
    // 与最新一条（bbb...）摘要相同，不应重新提请
    const merged = mergeItems(emptyPending(), decisions, [item('scale.spacing', { digest: 'bbbbbbbbbbbb' })])
    expect(merged.file.items).toEqual([])
    expect(merged.reraised).toEqual([])
  })

  it('replaceKinds：本次未再生成的候选组件/候选阶梯项会被清理，其余 kind 不受影响', () => {
    const pending: PendingFile = {
      version: 1,
      items: [item('component.aaa', { kind: 'component' }), item('scale.color'), item('rules.snap', { kind: 'rule' })],
    }
    const merged = mergeItems(pending, emptyDecisions(), [item('scale.color')], { replaceKinds: ['scale', 'component'] })
    expect(merged.file.items.map((i) => i.id)).toEqual(['rules.snap', 'scale.color'])
  })
  it('不传 replaceKinds 时不清理任何未出现在 incoming 里的项', () => {
    const pending: PendingFile = { version: 1, items: [item('component.aaa', { kind: 'component' }), item('scale.color')] }
    const merged = mergeItems(pending, emptyDecisions(), [])
    expect(merged.file.items.map((i) => i.id)).toEqual(['component.aaa', 'scale.color'])
  })
})

describe('exception 待确认项与决定（阶段 2 任务 3）', () => {
  it('kind 接受 exception，且可以带 values（登记具体是哪些普查取值的例外）', () => {
    const parsed = itemSchema.parse({
      id: 'exception.mask-opacity',
      phase: 2,
      kind: 'exception',
      title: '遮罩透明度例外',
      summary: '弹窗遮罩沿用设计取值，不新增变量',
      ref: 'governance/census/2026-09-26-proxy/values.json',
      values: [{ group: 'opacity', key: '0.6' }],
    })
    expect(parsed.kind).toBe('exception')
    expect(parsed.values).toEqual([{ group: 'opacity', key: '0.6' }])
  })

  it('values 可以有多条，且是可选字段——其余 kind 不写 values 也能通过', () => {
    const withMulti = itemSchema.parse({
      ...item('exception.strokes', { kind: 'exception' }),
      values: [{ group: 'color', key: '#123456' }, { group: 'color', key: '#654321@0.5' }],
    })
    expect(withMulti.values).toHaveLength(2)
    expect(() => itemSchema.parse(item('scale.color'))).not.toThrow()
  })

  it('values 里每条都必须有 group 与 key', () => {
    expect(() => itemSchema.parse({ ...item('exception.bad', { kind: 'exception' }), values: [{ group: 'color' }] })).toThrow()
  })

  it('decision 可以带 decidedBy，取值限定为「设计负责人」或「主会话（代为决定）」', () => {
    const base = { ...item('exception.x', { kind: 'exception' }), status: 'accepted' as const, note: '', decidedAt: '2026-09-26' }
    expect(decisionSchema.parse({ ...base, decidedBy: '主会话（代为决定）' }).decidedBy).toBe('主会话（代为决定）')
    expect(decisionSchema.parse({ ...base, decidedBy: '设计负责人' }).decidedBy).toBe('设计负责人')
    expect(() => decisionSchema.parse({ ...base, decidedBy: '别的什么人' })).toThrow()
  })

  // 接手 T3：设计负责人 2026-09-30 授权主会话对接手计划「待设计负责人决定」各项「按推荐方案执行，无需拍板」——
  // 这类决定不是设计负责人本人做的，也不是 D-3 已经收回的「代为决定」，决策记录要能如实标注。
  it('decision 的 decidedBy 还可以是「Claude Code（设计负责人授权）」', () => {
    const base = { ...item('rules.statusBarModel', { kind: 'rule' }), status: 'accepted' as const, note: '', decidedAt: '2026-09-30' }
    expect(decisionSchema.parse({ ...base, decidedBy: 'Claude Code（设计负责人授权）' }).decidedBy).toBe('Claude Code（设计负责人授权）')
  })

  it('decidedBy 是可选字段，不写也能通过（阶段 1 起的既有决定文件不用改）', () => {
    const base = { ...item('scale.color'), status: 'accepted' as const, note: '', decidedAt: '2026-09-26' }
    const parsed = decisionSchema.parse(base)
    expect(parsed.decidedBy).toBeUndefined()
  })
})

describe('localDate', () => {
  it('返回本地日历日期（YYYY-MM-DD），不是 UTC', () => {
    expect(localDate(new Date(2026, 8, 24, 23, 30))).toBe('2026-09-24')
    expect(localDate(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05')
  })
})

describe('resolveItems', () => {
  const pending: PendingFile = { version: 1, items: [item('component.aaa'), item('component.bbb'), item('scale.color')] }
  it('按前缀批量处理：移入决策记录并带上日期与说明', () => {
    const r = resolveItems(pending, emptyDecisions(), ['component.*'], 'rejected', '不组件化', '2026-09-25')
    expect(r.resolved).toEqual(['component.aaa', 'component.bbb'])
    expect(r.pending.items.map((i) => i.id)).toEqual(['scale.color'])
    expect(r.decisions.decisions.map((d) => [d.id, d.status, d.note, d.decidedAt])).toEqual([
      ['component.aaa', 'rejected', '不组件化', '2026-09-25'],
      ['component.bbb', 'rejected', '不组件化', '2026-09-25'],
    ])
  })
  it('驳回或修改不写说明时报错；没有匹配项时报错', () => {
    expect(() => resolveItems(pending, emptyDecisions(), ['scale.color'], 'modified', ' ', '2026-09-25')).toThrow('--note')
    expect(() => resolveItems(pending, emptyDecisions(), ['scale.none'], 'accepted', '', '2026-09-25')).toThrow('没有匹配')
  })
  it('matchIds 支持精确 id 与前缀', () => {
    expect(matchIds(pending.items, ['scale.color', 'component.a*']).map((i) => i.id)).toEqual(['component.aaa', 'scale.color'])
  })

  // 阶段 2 任务 8：主会话代为决定阶段 0/阶段 2 的部分待确认项时，需要在决策记录里标注是谁做的决定；
  // resolveItems 之前只接受 status/note/decidedAt，不接受 decidedBy，决定记录永远没有这个字段。
  it('可选的第 7 个参数 decidedBy 会写入每条决策记录', () => {
    const r = resolveItems(pending, emptyDecisions(), ['component.*'], 'accepted', '', '2026-09-26', '主会话（代为决定）')
    expect(r.decisions.decisions.map((d) => d.decidedBy)).toEqual(['主会话（代为决定）', '主会话（代为决定）'])
  })
  it('不传 decidedBy 时决策记录不带该字段（向后兼容既有调用方）', () => {
    const r = resolveItems(pending, emptyDecisions(), ['scale.color'], 'accepted', '', '2026-09-26')
    expect(r.decisions.decisions[0].decidedBy).toBeUndefined()
  })
  it('decidedBy 传入不合法的值时报错（复用 decisionSchema 的中文校验）', () => {
    expect(() =>
      resolveItems(pending, emptyDecisions(), ['scale.color'], 'accepted', '', '2026-09-26', '别的什么人' as Decision['decidedBy']),
    ).toThrow()
  })

  // final-fix-C（I6）：resolve 此前只能命中还在待确认列表里的项——一旦某项已经被「代为决定」
  // 移出待确认列表，设计负责人想推翻/追认它时，resolve 找不到匹配项而报错，与验收文档里写的
  // 用法矛盾。现在 resolve 也接受「最新一条决定是代为决定」的 id，即使它已经不在 pending 里。
  describe('resolve 代为决定的追认/推翻（不要求该 id 还在待确认列表里）', () => {
    const delegatedDecisions = (): DecisionFile => ({
      version: 1,
      decisions: [
        { ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-24', decidedBy: '主会话（代为决定）' },
      ],
    })
    const onlyPending: PendingFile = { version: 1, items: [item('scale.color')] }

    it('rules.snap 已经不在 pending 里，但最新决定是代为决定：resolve 能找到并追认', () => {
      const r = resolveItems(onlyPending, delegatedDecisions(), ['rules.snap'], 'accepted', '', '2026-09-26')
      expect(r.resolved).toEqual(['rules.snap'])
      // 追认后决策记录里应该有两条 rules.snap：旧的代为决定 + 新的追认，历史不删除
      const rulesSnapDecisions = r.decisions.decisions.filter((d) => d.id === 'rules.snap')
      expect(rulesSnapDecisions).toHaveLength(2)
      expect(rulesSnapDecisions[1]).toMatchObject({ status: 'accepted', decidedBy: '设计负责人' })
    })

    it('追认/推翻代为决定时不传 --by，默认落地为「设计负责人」', () => {
      const r = resolveItems(onlyPending, delegatedDecisions(), ['rules.snap'], 'modified', '改一下阈值', '2026-09-26')
      expect(r.decisions.decisions.at(-1)).toMatchObject({ decidedBy: '设计负责人', status: 'modified', note: '改一下阈值' })
    })

    it('传了 --by 时用传入的值，不强制覆盖成「设计负责人」', () => {
      const r = resolveItems(onlyPending, delegatedDecisions(), ['rules.snap'], 'accepted', '', '2026-09-26', '主会话（代为决定）')
      expect(r.decisions.decisions.at(-1)?.decidedBy).toBe('主会话（代为决定）')
    })

    it('推翻代为决定后，pending 文件不受影响（该 id 本来就不在 pending 里，不会被误删或误加）', () => {
      const r = resolveItems(onlyPending, delegatedDecisions(), ['rules.snap'], 'rejected', '推翻', '2026-09-26')
      expect(r.pending.items.map((i) => i.id)).toEqual(['scale.color'])
    })

    it('最新决定是设计负责人本人做的（不是代为决定）时，即使不在 pending 里，resolve 也找不到——这条能力只针对「代为决定」', () => {
      const decisions: DecisionFile = {
        version: 1,
        decisions: [{ ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-24', decidedBy: '设计负责人' }],
      }
      expect(() => resolveItems(onlyPending, decisions, ['rules.snap'], 'accepted', '', '2026-09-26')).toThrow('没有匹配')
    })

    it('前缀选择器同时命中 pending 里的项与代为决定的项', () => {
      const pending: PendingFile = { version: 1, items: [item('rules.lintExemptions', { kind: 'rule' })] }
      const r = resolveItems(pending, delegatedDecisions(), ['rules.*'], 'accepted', '', '2026-09-26')
      expect(r.resolved.sort()).toEqual(['rules.lintExemptions', 'rules.snap'])
      expect(r.pending.items).toEqual([])
    })
  })
})

describe('latestDecisionsById', () => {
  it('每个 id 只取文件里最后一条决定', () => {
    const decisions: Decision[] = [
      { ...item('scale.spacing'), status: 'accepted', note: '', decidedAt: '2026-09-24' },
      { ...item('scale.spacing'), status: 'modified', note: '改了', decidedAt: '2026-09-25' },
      { ...item('scale.color'), status: 'accepted', note: '', decidedAt: '2026-09-24' },
    ]
    const latest = latestDecisionsById(decisions)
    expect(latest.get('scale.spacing')).toMatchObject({ status: 'modified', decidedAt: '2026-09-25' })
    expect(latest.get('scale.color')).toMatchObject({ status: 'accepted' })
    expect(latest.size).toBe(2)
  })
})

describe('pruneDecidedDuplicates（final-fix-C I6：清理内容未变但仍滞留在待确认列表里的重复项）', () => {
  it('待确认项的 digest 与最新决定完全一致时，从待确认列表移除', () => {
    const pending: PendingFile = { version: 1, items: [item('exception.a', { kind: 'exception', digest: 'aaaaaaaaaaaa' })] }
    const decisions: DecisionFile = {
      version: 1,
      decisions: [{ ...item('exception.a', { kind: 'exception', digest: 'aaaaaaaaaaaa' }), status: 'accepted', note: '', decidedAt: '2026-09-24' }],
    }
    const { file, pruned } = pruneDecidedDuplicates(pending, decisions)
    expect(file.items).toEqual([])
    expect(pruned).toEqual(['exception.a'])
  })

  it('digest 不一致（内容已经变化）时保留——这是真正需要重新确认的项，不能被当成重复项清掉', () => {
    const pending: PendingFile = { version: 1, items: [item('scale.color', { digest: 'bbbbbbbbbbbb' })] }
    const decisions: DecisionFile = {
      version: 1,
      decisions: [{ ...item('scale.color', { digest: 'aaaaaaaaaaaa' }), status: 'accepted', note: '', decidedAt: '2026-09-24' }],
    }
    const { file, pruned } = pruneDecidedDuplicates(pending, decisions)
    expect(file.items.map((i) => i.id)).toEqual(['scale.color'])
    expect(pruned).toEqual([])
  })

  it('待确认项或决定任一没有 digest 时不当作重复项清掉（没有摘要无法确认内容真的没变）', () => {
    const pending: PendingFile = { version: 1, items: [item('rules.figmaWriteback', { kind: 'rule' })] }
    const decisions: DecisionFile = { version: 1, decisions: [] }
    const { file, pruned } = pruneDecidedDuplicates(pending, decisions)
    expect(file.items.map((i) => i.id)).toEqual(['rules.figmaWriteback'])
    expect(pruned).toEqual([])
  })

  it('没有对应决定的待确认项原样保留', () => {
    const pending: PendingFile = { version: 1, items: [item('scale.color', { digest: 'aaaaaaaaaaaa' })] }
    const { file, pruned } = pruneDecidedDuplicates(pending, emptyDecisions())
    expect(file.items.map((i) => i.id)).toEqual(['scale.color'])
    expect(pruned).toEqual([])
  })
})

describe('detectSeedDrift（final-fix-C I7：check 重建动态 seed 并标出摘要漂移）', () => {
  it('新鲜 seed 的摘要与待确认列表里存的不一致时报告漂移', () => {
    const fresh: PendingItem = { ...item('tokens.provisional', { kind: 'scale' }), detail: '新内容', digest: computeItemDigest({ detail: '新内容' }) }
    const pending: PendingFile = { version: 1, items: [{ ...item('tokens.provisional', { kind: 'scale' }), detail: '旧内容', digest: computeItemDigest({ detail: '旧内容' }) }] }
    const drift = detectSeedDrift([fresh], pending, emptyDecisions())
    expect(drift).toEqual([{ id: 'tokens.provisional', storedDigest: computeItemDigest({ detail: '旧内容' }), freshDigest: fresh.digest }])
  })

  it('摘要一致时不报告漂移', () => {
    const fresh: PendingItem = { ...item('tokens.provisional', { kind: 'scale' }), detail: 'x', digest: computeItemDigest({ detail: 'x' }) }
    const pending: PendingFile = { version: 1, items: [{ ...fresh }] }
    expect(detectSeedDrift([fresh], pending, emptyDecisions())).toEqual([])
  })

  it('待确认列表里没有、但已经被决定的项，也会与新鲜 seed 的摘要比对', () => {
    const fresh: PendingItem = { ...item('tokens.provisional', { kind: 'scale' }), detail: '新内容', digest: computeItemDigest({ detail: '新内容' }) }
    const decisions: DecisionFile = {
      version: 1,
      decisions: [{ ...item('tokens.provisional', { kind: 'scale' }), detail: '旧内容', digest: computeItemDigest({ detail: '旧内容' }), status: 'accepted', note: '', decidedAt: '2026-09-24' }],
    }
    const drift = detectSeedDrift([fresh], emptyPending(), decisions)
    expect(drift.map((d) => d.id)).toEqual(['tokens.provisional'])
  })

  it('没有摘要的固定文案 seed（如 rules.figmaWriteback）不参与漂移检测', () => {
    const fresh: PendingItem = item('rules.figmaWriteback', { kind: 'rule' })
    expect(detectSeedDrift([fresh], emptyPending(), emptyDecisions())).toEqual([])
  })

  it('seed 对应的 id 既不在待确认也没被决定过（尚未 seed）时不算漂移——那是 check 另一条「缺固定项」的检查', () => {
    const fresh: PendingItem = { ...item('tokens.provisional', { kind: 'scale' }), detail: 'x', digest: computeItemDigest({ detail: 'x' }) }
    expect(detectSeedDrift([fresh], emptyPending(), emptyDecisions())).toEqual([])
  })
})

describe('读写与检查', () => {
  it('文件不存在时视为空；保存后可读回；有待确认项时检查不通过', () => {
    const root = mkTmp()
    expect(loadPending(root, 0)).toEqual({ version: 1, items: [] })
    savePending(root, 0, { version: 1, items: [item('scale.color')] })
    expect(checkPhase(loadPending(root, 0), emptyDecisions())).toMatchObject({ ok: false, open: [{ id: 'scale.color' }] })
  })

  // final-fix-C（I6）：checkPhase 此前只看 pending.items，「代为决定、待设计负责人追认」的项
  // 一旦被移出 pending（比如经过 resolveItems 的代为决定路径处理过），check 就完全看不到它们了，
  // 但这些项一样是「设计负责人还有工作要做」——需要单独列出，且计入不通过。
  describe('checkPhase：区分真正待确认与代为决定待追认', () => {
    it('没有待确认项也没有代为决定待追认时通过', () => {
      expect(checkPhase(emptyPending(), emptyDecisions())).toEqual({ ok: true, open: [], delegatedAwaitingRatification: [] })
    })
    it('只有代为决定待追认（不在 pending 里）时不通过，且与 open 分开列出', () => {
      const decisions: DecisionFile = {
        version: 1,
        decisions: [{ ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-24', decidedBy: '主会话（代为决定）' }],
      }
      const result = checkPhase(emptyPending(), decisions)
      expect(result.ok).toBe(false)
      expect(result.open).toEqual([])
      expect(result.delegatedAwaitingRatification.map((d) => d.id)).toEqual(['rules.snap'])
    })
    it('同一个 id 后来又被设计负责人本人追认过（最新决定 decidedBy 是设计负责人）后，不再算待追认', () => {
      const decisions: DecisionFile = {
        version: 1,
        decisions: [
          { ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-24', decidedBy: '主会话（代为决定）' },
          { ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-26', decidedBy: '设计负责人' },
        ],
      }
      expect(checkPhase(emptyPending(), decisions)).toEqual({ ok: true, open: [], delegatedAwaitingRatification: [] })
    })
    it('最新决定是「Claude Code（设计负责人授权）」时不算待追认（设计负责人已授权按推荐方案执行、无需拍板）', () => {
      const decisions: DecisionFile = {
        version: 1,
        decisions: [
          { ...item('rules.statusBarModel', { kind: 'rule' }), status: 'accepted', note: '设计负责人授权按推荐执行（2026-09-30）：取 A', decidedAt: '2026-09-30', decidedBy: 'Claude Code（设计负责人授权）' },
        ],
      }
      expect(checkPhase(emptyPending(), decisions)).toEqual({ ok: true, open: [], delegatedAwaitingRatification: [] })
    })
    it('open 与代为决定待追认同时存在时都报告', () => {
      const pending: PendingFile = { version: 1, items: [item('scale.color')] }
      const decisions: DecisionFile = {
        version: 1,
        decisions: [{ ...item('rules.snap', { kind: 'rule' }), status: 'accepted', note: '', decidedAt: '2026-09-24', decidedBy: '主会话（代为决定）' }],
      }
      const result = checkPhase(pending, decisions)
      expect(result.ok).toBe(false)
      expect(result.open.map((i) => i.id)).toEqual(['scale.color'])
      expect(result.delegatedAwaitingRatification.map((d) => d.id)).toEqual(['rules.snap'])
    })
  })
  it('格式错误的治理文件报出路径', () => {
    const root = mkTmp()
    mkdirSync(join(root, 'governance', 'pending'), { recursive: true })
    writeFileSync(join(root, 'governance', 'pending', 'phase-0.json'), JSON.stringify({ version: 2, items: [] }))
    expect(() => loadPending(root, 0)).toThrow('治理文件格式错误')
  })
  it('格式错误的报错信息使用中文而非英文（zod 中文 locale）', () => {
    const root = mkTmp()
    mkdirSync(join(root, 'governance', 'pending'), { recursive: true })
    writeFileSync(join(root, 'governance', 'pending', 'phase-0.json'), JSON.stringify({ version: 2, items: [] }))
    let message = ''
    try {
      loadPending(root, 0)
    } catch (e) {
      message = (e as Error).message
    }
    expect(message).toContain('治理文件格式错误')
    expect(message).toContain('无效输入')
    expect(message).not.toContain('Invalid input')
  })
  it('阶段 0 的固定待确认项有取舍规则、豁免清单与命名规范', () => {
    expect(SEEDS[0].map((i) => i.id)).toEqual(['rules.snap', 'rules.lintExemptions', 'conventions.naming'])
  })
  it('阶段 1 的固定待确认项有 Figma 回写、暂定设计变量与命名规范修订，且都标着 phase 1', () => {
    expect(SEEDS[1].map((i) => i.id)).toEqual(['rules.figmaWriteback', 'tokens.provisional', 'conventions.namingRevision'])
    expect(SEEDS[1].every((i) => i.phase === 1)).toBe(true)
  })
  it('tokens.provisional 的 summary 写明数量、detail 列出真实的暂定变量路径', () => {
    const item = SEEDS[1].find((i) => i.id === 'tokens.provisional')
    expect(item?.kind).toBe('scale')
    expect(item?.detail?.length).toBeGreaterThan(0)
    const paths = item?.detail?.split('\n') ?? []
    expect(paths.length).toBeGreaterThan(0)
    expect(item?.summary).toContain(String(paths.length))
  })
  // 阶段 2 任务 8：候选阶梯本身（scale.*）由 pnpm census proxy 生成，不进 SEEDS——
  // SEEDS[2] 放没有普查产物可以自动生成的固定项，以及经现行设计稿复核后新增的历史取值例外。
  it('阶段 2 的固定待确认项有例外清单、弃用流程、模式结构与 Figma 核对，且都标着 phase 2', () => {
    expect(SEEDS[2].map((i) => i.id)).toEqual([
      'rules.phase2Exceptions', 'rules.deprecationFlow', 'conventions.modes', 'rules.figmaCompare',
      'exception.dingdong-features-legacy-type',
    ])
    expect(SEEDS[2].every((i) => i.phase === 2)).toBe(true)
  })
  it('阶段 2 固定待确认项不包含候选组件清单或候选阶梯（那些由普查生成，不是固定项）', () => {
    expect(SEEDS[2].some((i) => i.kind === 'component')).toBe(false)
    expect(SEEDS[2].some((i) => i.id.startsWith('scale.'))).toBe(false)
  })
  // Task 15：阶段 3 没有候选阶梯（普查只对 scale.* 生成，阶段 3 没有新的原始值阶梯变化），六项都是
  // 静态文案：候选组件识别的替代做法、契约 v2 迁移确认、antd 封装组件名单与退出条件、组件 status
  // 标注规则、衍生图标族、以及三处可能想推翻的视觉归一化裁决。
  it('阶段 3 的固定待确认项有候选组件、契约 v2、antd 封装、组件状态规则、衍生图标族与视觉归一化六项，且都标着 phase 3', () => {
    expect(SEEDS[3].map((i) => i.id)).toEqual([
      'component.candidates',
      'rules.contractV2Migration',
      'rules.antdWrappers',
      'rules.componentStatus',
      'component.derivedIconFamilies',
      'component.visualNormalizations',
    ])
    expect(SEEDS[3].every((i) => i.phase === 3)).toBe(true)
  })
  it('阶段 3 固定待确认项不包含候选阶梯（阶段 3 没有普查产物需要重新提请确认）', () => {
    expect(SEEDS[3].some((i) => i.id.startsWith('scale.'))).toBe(false)
  })
})
