// 页面生成评测集（优化清单 3.1）：评分逻辑、用例本身的写法、自检模式。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { Issue, PageConfig } from '../src/core.js'
import { CASES_FILE, loadCases, main, scorePage, summarize, topLevelFloors, allFloors } from '../scripts/eval-pages.js'
import type { EvalCase } from '../scripts/eval-pages.js'

const created: string[] = []
afterEach(() => {
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function page(overrides: Partial<PageConfig> = {}): PageConfig {
  return {
    id: 'demo',
    title: '示例',
    dsVersion: '0.1.0',
    template: { type: 'secondary' },
    slots: { content: [{ id: 'a', type: 'ProductWaterfall' }, { id: 'b', type: 'PageNotice' }] },
    ...overrides,
  } as PageConfig
}

const CASE: EvalCase = {
  id: 'demo',
  title: '示例',
  brief: '做一个示例页',
  reference: null,
  expect: { template: 'secondary', mustUse: ['ProductWaterfall', 'PageNotice'], mustNotUse: ['CartSettleBar'], blocks: { min: 2, max: 4 } },
}

describe('scorePage', () => {
  it('全部符合：每一项都通过，得分 1', () => {
    const r = scorePage(page(), [], CASE)
    expect(r.pass).toBe(true)
    expect(r.valid).toBe(true)
    expect(r.score).toBe(1)
    // 校验通过、骨架、两个必须楼层、不该用的楼层、楼层数范围
    expect(r.checks).toHaveLength(6)
  })

  it('校验有 error 就算不可渲染；warning 不影响', () => {
    const warn: Issue = { code: 'W_X', level: 'warning', path: '/slots', message: '提示' }
    const err: Issue = { code: 'E_X', level: 'error', path: '/slots/content/0', message: '坏了' }
    expect(scorePage(page(), [warn], CASE).valid).toBe(true)
    const bad = scorePage(page(), [err], CASE)
    expect(bad.valid).toBe(false)
    expect(bad.pass).toBe(false)
    expect(bad.checks[0]).toMatchObject({ name: '校验通过', pass: false })
    expect(bad.checks[0]!.detail).toContain('E_X')
  })

  it('骨架不对、缺必须楼层、出现禁用楼层、楼层数越界，各自单独扣分并说明原因', () => {
    const wrong = page({
      template: { type: 'primary' },
      slots: { content: [{ id: 'a', type: 'ProductWaterfall' }, { id: 'c', type: 'CartSettleBar' }, { id: 'd', type: 'X1' }, { id: 'e', type: 'X2' }, { id: 'f', type: 'X3' }] },
    } as Partial<PageConfig>)
    const r = scorePage(wrong, [], CASE)
    const failed = Object.fromEntries(r.checks.filter((c) => !c.pass).map((c) => [c.name, c.detail]))
    expect(failed['骨架是 secondary']).toBe('实际是 primary')
    expect(Object.keys(failed)).toContain('用了 PageNotice')
    expect(failed['没有用不该用的楼层']).toBe('出现了 CartSettleBar')
    expect(failed['楼层数在 2~4 之间']).toBe('实际 5 个')
    expect(r.pass).toBe(false)
    expect(r.score).toBeCloseTo(2 / 6)
  })

  it('浮层里的楼层算「用了」，但不计入顶层楼层数', () => {
    const withOverlay = page({
      slots: { content: [{ id: 'a', type: 'ProductWaterfall' }, { id: 'b', type: 'X1' }] },
      overlays: { sheet1: { template: { type: 'sheet' }, slots: { content: [{ id: 'o1', type: 'PageNotice' }] } } },
    } as Partial<PageConfig>)
    expect(topLevelFloors(withOverlay)).toEqual(['ProductWaterfall', 'X1'])
    expect(allFloors(withOverlay)).toEqual(['ProductWaterfall', 'X1', 'PageNotice'])
    const r = scorePage(withOverlay, [], CASE)
    expect(r.checks.find((c) => c.name === '用了 PageNotice')?.pass).toBe(true)
    expect(r.checks.find((c) => c.name.startsWith('楼层数'))?.pass).toBe(true)
  })
})

describe('summarize', () => {
  it('通过率、可渲染率、平均得分', () => {
    const ok = scorePage(page(), [], CASE)
    const bad = scorePage(page({ template: { type: 'primary' } } as Partial<PageConfig>), [], CASE)
    const s = summarize([ok, bad, bad, bad])
    expect(s.total).toBe(4)
    expect(s.passed).toBe(1)
    expect(s.passRate).toBe(0.25)
    expect(s.validRate).toBe(1)
    expect(s.meanScore).toBeCloseTo((1 + 3 * (5 / 6)) / 4)
  })
  it('没有用例时全是 0，不出现 NaN', () => {
    expect(summarize([])).toEqual({ total: 0, passed: 0, passRate: 0, validRate: 0, meanScore: 0 })
  })
})

describe('评测用例（eval/cases.json）', () => {
  it('写法没问题：id 不重复，骨架和楼层都是已注册的，复刻类的参考页面都存在', () => {
    const { cases, problems } = loadCases()
    expect(problems).toEqual([])
    expect(cases.length).toBeGreaterThanOrEqual(24)
    expect(cases.filter((c) => c.reference !== null).length).toBeGreaterThanOrEqual(20)
    expect(cases.filter((c) => c.reference === null).length).toBeGreaterThanOrEqual(3)
  })

  it('复刻类每个参考页面只被一条用例用到，22 个页面一个不落', () => {
    const refs = loadCases().cases.map((c) => c.reference).filter((r): r is string => r !== null)
    expect(new Set(refs).size).toBe(refs.length)
    expect(refs).toHaveLength(22)
  })

  it('能发现写错的用例：未注册的楼层、骨架、不存在的参考页面、范围颠倒、重复 id', () => {
    const dir = mkdtempSync(join(tmpdir(), 'eval-cases-'))
    created.push(dir)
    const bad = {
      cases: [
        { id: 'a', title: 'a', brief: '需求', reference: '没有这个页面', expect: { template: 'nope', mustUse: ['NoSuchBlock'], mustNotUse: [], blocks: { min: 5, max: 2 } } },
        { id: 'a', title: 'a2', brief: ' ', reference: null, expect: { template: 'secondary', mustUse: [], mustNotUse: [], blocks: { min: 1, max: 2 } } },
      ],
    }
    const file = join(dir, 'cases.json')
    writeFileSync(file, JSON.stringify(bad))
    const { problems } = loadCases(file)
    const text = problems.join('\n')
    expect(text).toContain('骨架「nope」不是已注册的骨架')
    expect(text).toContain('楼层「NoSuchBlock」不是已注册的楼层')
    expect(text).toContain('楼层数范围不合理（5~2）')
    expect(text).toContain('参考页面「没有这个页面」不存在')
    expect(text).toContain('id 重复')
    expect(text).toContain('缺少需求描述')
    expect(text).toContain('mustUse 不能为空')
  })
})

describe('自检模式', () => {
  it('用仓库里的参考页面给复刻类用例打分，22 条全部通过，退出码 0', async () => {
    const lines: string[] = []
    const code = await main([], { log: (s) => lines.push(s), error: (s) => lines.push(`ERR ${s}`) })
    const text = lines.join('\n')
    expect(text).toContain('共 22 条：通过 22（100%），可渲染 100%，平均得分 100%')
    expect(text).toContain('另有 3 条新页面类用例，自检不打分')
    expect(code).toBe(0)
  })

  it('指定不存在的用例 id 时报错、退出码 1', async () => {
    const lines: string[] = []
    const code = await main(['--case', 'no-such-case'], { log: (s) => lines.push(s), error: (s) => lines.push(s) })
    expect(lines.join('\n')).toContain('没有这些用例：no-such-case')
    expect(code).toBe(1)
  })

  it('CASES_FILE 指向 packages/page/eval/cases.json', () => {
    expect(CASES_FILE.endsWith('packages/page/eval/cases.json')).toBe(true)
  })
})
