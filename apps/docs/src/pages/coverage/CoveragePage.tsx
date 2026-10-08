// 覆盖率看板（阶段 4–5 修复波 Track 5.5，评审 I5）：总体方案 §7.3 要求文档站有
// 「覆盖率」栏目，阶段 5 验收也把它列为验收项，但 `App.tsx` 此前只有 4 条路由。
//
// 数据来自 `data/coverage.ts`（最新一份 `governance/census/<日期>/coverage.json`，即
// `pnpm tokens:coverage` 的产物）与 `governance/decisions/*.json` 里已接受的例外登记。
// 一份普查都没有时给出"先运行命令"的提示，而不是报错或显示 0%。
//
// 颜色只用 docs-* 类（文档站方案 §4，test/docs-color-classes.test.ts 守着）：语义颜色类在深色外壳里不会变色。
// 同步进文档站分支时按任务 2 的映射改过；一级标题与导语同别的栏目（docs-text-h1、docs-page-lead）。
import { CATEGORY_LABELS, acceptedExceptions, groupLabel, latestCoverage } from '../../data/coverage.js'
import { DocsHeading } from '../../layout/DocsHeading.js'

function percent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`
}

function StatRow({ label, stat }: { label: string; stat: { occurrences: number; covered: number; ratio: number } }) {
  return (
    <tr className="border-b docs-border">
      <td className="py-8 type-standard-14 docs-fg">{label}</td>
      <td className="py-8 type-standard-14 docs-fg-muted">{stat.covered}</td>
      <td className="py-8 type-standard-14 docs-fg-muted">{stat.occurrences}</td>
      <td className="py-8 type-standard-14 docs-fg">{percent(stat.ratio)}</td>
    </tr>
  )
}

export function CoveragePage() {
  if (!latestCoverage) {
    return (
      <div>
        <h1 className="docs-text-h1 docs-fg">覆盖率</h1>
        <p className="docs-page-lead docs-text-body docs-fg-muted">
          还没有普查数据。先运行 <code className="type-standard-12">pnpm census proxy</code> 生成普查，
          再运行 <code className="type-standard-12">pnpm tokens:coverage</code> 产出覆盖率报告，本页会自动读取最新一份。
        </p>
      </div>
    )
  }

  const report = latestCoverage
  const uncovered = report.values.filter((value) => value.status === 'uncovered')
  const exceptional = report.values.filter((value) => value.status === 'exception')

  return (
    <div className="flex flex-col gap-24">
      <div>
        <h1 className="docs-text-h1 docs-fg">覆盖率</h1>
        <p className="docs-page-lead docs-text-body docs-fg-muted">
          普查目录 <code className="type-standard-12">{report.census}</code>，生成时间 {report.generatedAt}。
          按类别逐条比对设计变量，命中/归并/例外/未覆盖四种状态都能追溯到具体取值与出处。
        </p>
      </div>

      <section className="flex flex-col gap-8">
        <DocsHeading level={2} className="type-header-18 docs-fg">总体</DocsHeading>
        <p className="type-header-28 docs-fg-accent" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {percent(report.total.ratio)}
        </p>
        <p className="type-standard-14 docs-fg-muted">
          已覆盖 {report.total.covered} / 共 {report.total.occurrences} 次取值；
          排除「阶段 2 新增组件层变量」这一档 credit 后为 {percent(report.coverageWithoutPhase2Components)}。
        </p>
      </section>

      <section className="flex flex-col gap-8">
        <DocsHeading level={2} className="type-header-18 docs-fg">按「凭什么覆盖」拆分</DocsHeading>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b docs-border">
              <th className="py-8 text-left type-standard-12 docs-fg-subtle">来源</th>
              <th className="py-8 text-left type-standard-12 docs-fg-subtle">出现次数</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b docs-border">
              <td className="py-8 type-standard-14 docs-fg">语义变量</td>
              <td className="py-8 type-standard-14 docs-fg-muted">{report.byTier.semantic}</td>
            </tr>
            <tr className="border-b docs-border">
              <td className="py-8 type-standard-14 docs-fg">阶段 1 组件层变量</td>
              <td className="py-8 type-standard-14 docs-fg-muted">{report.byTier.componentPhase1}</td>
            </tr>
            <tr className="border-b docs-border">
              <td className="py-8 type-standard-14 docs-fg">阶段 2 新增组件层变量</td>
              <td className="py-8 type-standard-14 docs-fg-muted">{report.byTier.componentPhase2}</td>
            </tr>
            <tr className="border-b docs-border">
              <td className="py-8 type-standard-14 docs-fg">已登记例外</td>
              <td className="py-8 type-standard-14 docs-fg-muted">{report.byTier.exception}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-8">
        <DocsHeading level={2} className="type-header-18 docs-fg">按类别</DocsHeading>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b docs-border">
              <th className="py-8 text-left type-standard-12 docs-fg-subtle">类别</th>
              <th className="py-8 text-left type-standard-12 docs-fg-subtle">已覆盖</th>
              <th className="py-8 text-left type-standard-12 docs-fg-subtle">总出现次数</th>
              <th className="py-8 text-left type-standard-12 docs-fg-subtle">覆盖率</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(report.byCategory).map(([category, stat]) => (
              <StatRow key={category} label={CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] ?? category} stat={stat} />
            ))}
          </tbody>
        </table>
      </section>

      <section className="flex flex-col gap-8">
        {/* 标题里带条数，id 不按文字算（条数一变 id 就变，深链接失效）：写死成不带条数的 slug（跟进计划 F4） */}
        <DocsHeading level={2} id="未覆盖取值" className="type-header-18 docs-fg">未覆盖取值（{uncovered.length}）</DocsHeading>
        {uncovered.length === 0 ? (
          <p className="type-standard-14 docs-fg-muted">没有未覆盖的取值。</p>
        ) : (
          <ul className="flex flex-col gap-8">
            {uncovered.map((value) => (
              <li key={`${value.group}-${value.key}`} className="flex flex-col gap-4 border-b docs-border pb-8">
                <span className="type-standard-14 docs-fg">
                  [{groupLabel(value.group)}] {value.key}（出现 {value.count} 次）
                </span>
                <span className="type-standard-12 docs-fg-subtle">
                  {value.samples.slice(0, 3).map((sample) => `${sample.source} ${sample.ref}`).join('；')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-8">
        <DocsHeading level={2} id="已登记例外" className="type-header-18 docs-fg">已登记例外（{exceptional.length}）</DocsHeading>
        {exceptional.length === 0 ? (
          <p className="type-standard-14 docs-fg-muted">没有落在例外上的取值。</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {exceptional.map((value) => (
              <li key={`${value.group}-${value.key}`} className="type-standard-14 docs-fg-muted">
                [{groupLabel(value.group)}] {value.key}
              </li>
            ))}
          </ul>
        )}
        <p className="type-standard-12 docs-fg-subtle">
          治理记录里已接受的例外共 {acceptedExceptions.length} 条（来源：governance/decisions/*.json），
          详细理由见「设计变量」页的例外说明与治理记录。
        </p>
      </section>
    </div>
  )
}
