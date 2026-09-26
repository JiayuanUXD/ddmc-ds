// 阶段 2 任务 7 需求 4/7：「普查与覆盖」页读取夹具 coverage.json——不依赖仓库里真实的
// governance/census/*/coverage.json（那份数据会随普查重跑变化，不是稳定的测试夹具），而是直接
// 构造一份符合共享接口 C 形状的 CoverageReport 通过 props 注入（CoveragePage 的 report/exceptions
// 都可以从外部传入，默认才取 data/coverage.ts 读到的真实数据）。CoveragePage 不用任何
// react-router 的 hook，不需要包 MemoryRouter。
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { CoverageReport, Decision } from '../../src/data/coverage.js'
import { CoveragePage } from '../../src/pages/tokens/CoveragePage.js'

const FIXTURE_REPORT: CoverageReport = {
  generatedAt: '2099-01-01T00:00:00.000Z',
  census: '2099-01-01-fixture',
  total: { occurrences: 200, covered: 150, ratio: 0.75 },
  byCategory: {
    color: { occurrences: 50, covered: 50, ratio: 1 },
    gradient: { occurrences: 10, covered: 10, ratio: 1 },
    typography: { occurrences: 40, covered: 30, ratio: 0.75 },
    spacing: { occurrences: 60, covered: 40, ratio: 0.6667 },
    radius: { occurrences: 20, covered: 10, ratio: 0.5 },
    stroke: { occurrences: 5, covered: 5, ratio: 1 },
    shadow: { occurrences: 5, covered: 0, ratio: 0 },
    opacity: { occurrences: 5, covered: 0, ratio: 0 },
    blur: { occurrences: 5, covered: 5, ratio: 1 },
  },
  byTier: { semantic: 120, componentPhase1: 20, componentPhase2: 8, exception: 2 },
  coverageWithoutPhase2Components: 0.71,
  values: [
    {
      group: 'spacing',
      key: '17',
      count: 33,
      status: 'uncovered',
      samples: [{ source: '夹具来源', ref: '夹具节点 A（fixture:1）' }],
    },
    {
      group: 'radius',
      key: '7',
      count: 12,
      status: 'uncovered',
      samples: [{ source: '夹具来源', ref: '夹具节点 B（fixture:2）' }],
    },
    {
      group: 'color',
      key: '#ABCDEF',
      count: 5,
      status: 'exact',
      token: 'color.bg.brand',
      distance: 0,
      samples: [{ source: '夹具来源', ref: '夹具节点 C（fixture:3）' }],
    },
  ],
}

const FIXTURE_EXCEPTIONS: Decision[] = [
  {
    id: 'exception.fixture-demo',
    phase: 99,
    kind: 'exception',
    title: '夹具例外标题',
    summary: '这是一条只在测试夹具里出现的例外说明文字。',
    ref: 'test/fixture-ref.md',
    values: [{ group: 'spacing', key: '17' }],
    status: 'accepted',
    note: '',
    decidedAt: '2099-01-01',
    decidedBy: '主会话（代为决定）',
  },
]

describe('普查与覆盖页：读取夹具 coverage.json', () => {
  it('展示夹具的总覆盖率', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={[]} />)
    // exact: true——夹具里文字类别的分类占比恰好也是 75.0%（30/40），子串匹配会连带命中那一行；
    // 断言收窄到"整段文字就是 75.0%"的那一个元素，也就是总覆盖率本身。
    await expect.element(screen.getByText('75.0%', { exact: true })).toBeInTheDocument()
    expect(screen.container.textContent).toContain('2099-01-01-fixture')
    expect(screen.container.textContent).toContain('共 200 次出现，覆盖 150 次')
  })

  it('分类覆盖率按夹具的九个类别分别展示', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={[]} />)
    await expect.element(screen.getByText('分类覆盖率')).toBeInTheDocument()
    // 圆角 50%、阴影 0% 是夹具里刻意设成两个边界值的分类，分别验证"归并的百分比格式"与
    // "覆盖率为零也能正常展示"两种情形。
    expect(screen.container.textContent).toContain('50.0%（10/20）')
    expect(screen.container.textContent).toContain('0.0%（0/5）')
  })

  it('未覆盖取值按次数从高到低排序，并展示出处', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={[]} />)
    await expect.element(screen.getByText('未覆盖取值')).toBeInTheDocument()
    const text = screen.container.textContent ?? ''
    expect(text).toContain('间距 · 17')
    expect(text).toContain('圆角 · 7')
    expect(text).toContain('夹具节点 A（fixture:1）')
    // 出现次数 33 的那条应该排在次数 12 的前面。
    expect(text.indexOf('间距 · 17')).toBeLessThan(text.indexOf('圆角 · 7'))
    // 状态是 exact（已命中）的取值不属于"未覆盖"，不应该出现在这一节。
    expect(text).not.toContain('#ABCDEF')
  })

  it('已登记例外展示夹具传入的说明', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={FIXTURE_EXCEPTIONS} />)
    await expect.element(screen.getByText('夹具例外标题')).toBeInTheDocument()
    expect(screen.container.textContent).toContain('这是一条只在测试夹具里出现的例外说明文字。')
    expect(screen.container.textContent).toContain('覆盖 1 条取值')
  })

  it('没有报告数据时给出中文提示，而不是报错或空白', async () => {
    const screen = await render(<CoveragePage report={undefined} exceptions={[]} />)
    await expect.element(screen.getByText(/还没有普查覆盖率数据/)).toBeInTheDocument()
    expect(screen.container.textContent).toContain('pnpm census proxy && pnpm tokens:coverage')
  })
})
