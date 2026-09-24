import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkPhase, loadPending, matchIds, mergeItems, resolveItems, savePending,
  type DecisionFile, type PendingFile, type PendingItem,
} from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

const item = (id: string, extra: Partial<PendingItem> = {}): PendingItem => ({
  id, phase: 0, kind: 'scale', title: id, summary: `${id} 的摘要`, ref: 'x', ...extra,
})
const emptyPending = (): PendingFile => ({ version: 1, items: [] })
const emptyDecisions = (): DecisionFile => ({ version: 1, decisions: [] })

describe('mergeItems', () => {
  it('追加新项、同 id 替换、已有决定的跳过，按 id 排序', () => {
    const decisions = emptyDecisions()
    decisions.decisions.push({ ...item('scale.radius'), status: 'accepted', note: '', decidedAt: '2026-09-24' })
    const merged = mergeItems({ version: 1, items: [item('scale.spacing', { summary: '旧' })] }, decisions, [
      item('scale.spacing', { summary: '新' }),
      item('scale.color'),
      item('scale.radius'),
    ])
    expect(merged.items.map((i) => [i.id, i.summary])).toEqual([
      ['scale.color', 'scale.color 的摘要'],
      ['scale.spacing', '新'],
    ])
  })
  it('拒绝格式不对的 id', () => {
    expect(() => mergeItems(emptyPending(), emptyDecisions(), [item('坏的 id')])).toThrow()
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
})

describe('读写与检查', () => {
  it('文件不存在时视为空；保存后可读回；有待确认项时检查不通过', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-'))
    expect(loadPending(root, 0)).toEqual({ version: 1, items: [] })
    savePending(root, 0, { version: 1, items: [item('scale.color')] })
    expect(checkPhase(loadPending(root, 0))).toMatchObject({ ok: false, open: [{ id: 'scale.color' }] })
  })
  it('格式错误的治理文件报出路径', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-'))
    mkdirSync(join(root, 'governance', 'pending'), { recursive: true })
    writeFileSync(join(root, 'governance', 'pending', 'phase-0.json'), JSON.stringify({ version: 2, items: [] }))
    expect(() => loadPending(root, 0)).toThrow('治理文件格式错误')
  })
  it('格式错误的报错信息使用中文而非英文（zod 中文 locale）', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-'))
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
})
