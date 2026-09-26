import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { localDate } from '../src/local-date.js'
import {
  checkPhase, decisionSchema, itemSchema, loadPending, matchIds, mergeItems, resolveItems, savePending,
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
      summary: '弹窗遮罩沿用 ddds 实际值，不新增变量',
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
})

describe('读写与检查', () => {
  it('文件不存在时视为空；保存后可读回；有待确认项时检查不通过', () => {
    const root = mkTmp()
    expect(loadPending(root, 0)).toEqual({ version: 1, items: [] })
    savePending(root, 0, { version: 1, items: [item('scale.color')] })
    expect(checkPhase(loadPending(root, 0))).toMatchObject({ ok: false, open: [{ id: 'scale.color' }] })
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
  // SEEDS[2] 只放没有普查产物可以自动生成的四项：例外清单、弃用流程、模式结构、Figma 核对工具的实际核对。
  it('阶段 2 的固定待确认项有例外清单、弃用流程、模式结构与 Figma 核对，且都标着 phase 2', () => {
    expect(SEEDS[2].map((i) => i.id)).toEqual([
      'rules.phase2Exceptions', 'rules.deprecationFlow', 'conventions.modes', 'rules.figmaCompare',
    ])
    expect(SEEDS[2].every((i) => i.phase === 2)).toBe(true)
  })
  it('阶段 2 固定待确认项不包含候选组件清单或候选阶梯（那些由普查生成，不是固定项）', () => {
    expect(SEEDS[2].some((i) => i.kind === 'component')).toBe(false)
    expect(SEEDS[2].some((i) => i.id.startsWith('scale.'))).toBe(false)
  })
})
