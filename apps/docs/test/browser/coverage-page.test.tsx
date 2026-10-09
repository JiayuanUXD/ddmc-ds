// 阶段 2 任务 7 需求 4/7：「普查与覆盖」页读取夹具 coverage.json——不依赖仓库里真实的
// governance/census/*/coverage.json（那份数据会随普查重跑变化，不是稳定的测试夹具），而是直接
// 构造一份符合共享接口 C 形状的 CoverageReport 通过 props 注入（CoveragePage 的 report/exceptions
// 都可以从外部传入，默认才取 data/coverage.ts 读到的真实数据）。CoveragePage 不用任何
// react-router 的 hook，不需要包 MemoryRouter。
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { CoverageReport, Decision } from '../../src/data/coverage.js'
import { latestAcceptedExceptions } from '../../src/data/coverage.js'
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
      samples: [
        { source: '夹具来源', ref: '夹具节点 A（fixture:1）' },
        { source: '源码扫描', ref: 'src/blocks/夹具/index.tsx / 第46行' },
      ],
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

// 解耦修复轮 1（评审 I-4）：真实数据进文档站时已经去掉了标题、摘要等原文字段（scripts/governance-decisions-plugin.ts）；
// 夹具故意带上这两个字段，证明组件本身也不渲染它们——页面只显示 id、取值、状态与文档站自己的说明。
const FIXTURE_EXCEPTIONS = [
  {
    id: 'exception.fixture-demo',
    phase: 99,
    kind: 'exception',
    title: '夹具例外标题',
    summary: '这是一条只在测试夹具里出现的例外说明文字。',
    ref: 'test/fixture-ref.md',
    values: [{ group: 'spacing', key: '17' }],
    status: 'accepted',
    decidedAt: '2099-01-01',
  },
] as unknown as Decision[]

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
    // 普查当时的源码扫描样本记的是另一个代码仓库的文件路径：本仓库独立以后不展示代码位置（2026-10-09 设计负责人：两个项目不再有关系）
    expect(text).not.toContain('src/blocks/夹具/index.tsx')
    // 出现次数 33 的那条应该排在次数 12 的前面。
    expect(text.indexOf('间距 · 17')).toBeLessThan(text.indexOf('圆角 · 7'))
    // 状态是 exact（已命中）的取值不属于"未覆盖"，不应该出现在这一节。
    expect(text).not.toContain('#ABCDEF')
  })

  it('已登记例外显示 id、取值、状态与文档站自己的说明，不显示治理记录的标题与摘要原文', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={FIXTURE_EXCEPTIONS} />)
    await expect.element(screen.getByText('exception.fixture-demo')).toBeInTheDocument()
    const text = screen.container.textContent ?? ''
    expect(text).toContain('[间距] 17')
    expect(text).toContain('已接受')
    expect(text).toContain('覆盖 1 条取值')
    expect(text).toContain('来源：治理记录 governance/decisions/phase-99.json')
    // 夹具 id 不在文档站的说明表里：显示兜底说明，提示去看治理记录
    expect(text).toContain('文档站还没有这条例外的说明')
    expect(text).not.toContain('夹具例外标题')
    expect(text).not.toContain('这是一条只在测试夹具里出现的例外说明文字。')
  })

  it('没有报告数据时给出中文提示，而不是报错或空白', async () => {
    const screen = await render(<CoveragePage report={undefined} exceptions={[]} />)
    await expect.element(screen.getByText(/还没有普查覆盖率数据/)).toBeInTheDocument()
    expect(screen.container.textContent).toContain('pnpm census proxy && pnpm tokens:coverage')
  })

  // final-fix-D（D4，I4/I5）：总覆盖率旁边要能看到按层级（归属）拆分的数字，以及排除阶段 2 新增
  // 组件层变量credit后的覆盖率——此前页面只有总覆盖率与分类覆盖率，byTier/coverageWithoutPhase2Components
  // 两个字段已经在共享接口 C 里、也已经进了夹具，但页面从来没有渲染过它们。
  it('总覆盖率旁边展示按层级拆分（byTier）与排除阶段 2 组件层变量后的覆盖率', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={[]} />)
    const text = screen.container.textContent ?? ''
    expect(text).toContain('语义变量')
    expect(text).toContain('120')
    expect(text).toContain('阶段 1')
    expect(text).toContain('20')
    expect(text).toContain('阶段 2')
    expect(text).toContain('8')
    expect(text).toContain('已登记例外')
    expect(text).toContain('2')
    // coverageWithoutPhase2Components = 0.71 → 71.0%
    expect(text).toContain('71.0%')
  })

  // final-fix-D（D4，I4/I5）：页面必须写明这是代理普查（不是全链路 REST 普查），范围偏商详与业务
  // 组件，令牌到位后要重跑——此前页面对着 99.7%（历史上某次构建的真实数字）完全没有这个说明，
  // 容易让人误以为这就是全链路的真实覆盖率。
  it('展示代理普查的范围局限说明（来源范围、商详偏向、待重跑 REST 普查）', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={[]} />)
    const text = screen.container.textContent ?? ''
    expect(text).toContain('代理普查')
    expect(text).toContain('商品详情')
    expect(text).toContain('REST')
  })

  // final-fix-D（D4，I4/I5）：coverage.md 的「计数口径」小节（final-fix-C C3 新增）此前只在生成的
  // markdown 报告里，文档站页面完全没有对应展示——设计负责人如果只看网页，看不到这些计数颗粒度/
  // 重复计数/跳过取值的说明。
  it('展示计数口径说明（计数颗粒度、重复计数、跳过取值不计分母的局限）', async () => {
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={[]} />)
    const text = screen.container.textContent ?? ''
    expect(text).toContain('计数口径')
  })

  // final-fix-D（D4）：端到端复核 latestAcceptedExceptions（final-fix-C C4）与本组件的接线——
  // 一条例外先被接受、后来又被推翻，只看最新决定后应该从「已登记例外」清单里消失；同一批决定里
  // 另一条仍然生效的例外应该照常展示。TokensPage.tsx 真实接线就是
  // `latestAcceptedExceptions(allDecisions)`，这里用同一个函数处理构造好的决定数组，验证组件渐染
  // 结果，不是只模拟「调用方已经过滤好」这个前提。
  it('例外先接受后推翻：latestAcceptedExceptions 过滤后传入，页面不再展示这条例外；仍生效的另一条照常展示', async () => {
    const decisions: Decision[] = [
      {
        id: 'exception.overturned-demo', phase: 2, kind: 'exception', ref: 'test/fixture-ref.md',
        values: [{ group: 'color', key: '#000000' }], status: 'accepted', decidedAt: '2026-09-26',
      },
      {
        id: 'exception.overturned-demo', phase: 2, kind: 'exception', ref: 'test/fixture-ref.md',
        values: [{ group: 'color', key: '#000000' }], status: 'rejected', decidedAt: '2026-09-27',
      },
      {
        id: 'exception.still-active-demo', phase: 2, kind: 'exception', ref: 'test/fixture-ref.md',
        values: [{ group: 'color', key: '#111111' }], status: 'accepted', decidedAt: '2026-09-26',
      },
    ]
    const screen = await render(<CoveragePage report={FIXTURE_REPORT} exceptions={latestAcceptedExceptions(decisions)} />)
    expect(screen.container.textContent).not.toContain('exception.overturned-demo')
    await expect.element(screen.getByText('exception.still-active-demo')).toBeInTheDocument()
  })
})
