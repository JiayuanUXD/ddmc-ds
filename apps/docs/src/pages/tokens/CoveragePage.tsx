// 「普查与覆盖」页（阶段 2 任务 7 需求 4，架构方案 §7.3 `/coverage` 的收窄版本——这里只做设计
// 变量的普查覆盖率，不是该规格描述的、涵盖组件实现率/候选组件/页面结构化进度的全站总览页，那部分
// 留给后续阶段）：总覆盖率与分类覆盖率、未覆盖取值（按次数排序，附出处）、已登记例外。
//
// `report`/`exceptions` 完全由调用方传入（TokensPage.tsx 传真实数据 latestCoverage/
// acceptedExceptions）——这个组件本身不读 data/coverage.ts 的模块级数据，只是纯粹按 props
// 渐染。测试用一份构造好的夹具直接传入，不需要真的在磁盘上放一份
// governance/census/.../coverage.json 再靠 import.meta.glob 读出来，也不用 mock 模块（阶段 2
// 任务 7 需求 7：覆盖页读取夹具 coverage.json）。
import type { CoverageCategory, CoverageReport, Decision } from '../../data/coverage.js'
import { CATEGORY_LABELS, groupLabel } from '../../data/coverage.js'

function ratioText(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`
}

function TotalStat({ report }: { report: CoverageReport }) {
  return (
    <section className="flex flex-col gap-8">
      <h2 className="type-header-18 text-primary">总覆盖率</h2>
      <p className="type-standard-14 text-secondary">
        普查目录 {report.census} · 生成于 {report.generatedAt}
      </p>
      <p className="type-header-24 text-brand">{ratioText(report.total.ratio)}</p>
      <p className="type-standard-12 text-tertiary">
        共 {report.total.occurrences} 次出现，覆盖 {report.total.covered} 次
      </p>
    </section>
  )
}

function CategoryTable({ report }: { report: CoverageReport }) {
  const categories = Object.keys(CATEGORY_LABELS) as CoverageCategory[]
  return (
    <section className="flex flex-col gap-8">
      <h2 className="type-header-18 text-primary">分类覆盖率</h2>
      <div className="flex flex-col">
        {categories.map((category) => {
          const stat = report.byCategory[category]
          return (
            <div key={category} className="flex flex-wrap items-center justify-between gap-16 border-b border-subtle py-8">
              <span className="type-standard-12 text-primary">{CATEGORY_LABELS[category]}</span>
              <span className="type-standard-12 text-secondary">
                {ratioText(stat.ratio)}（{stat.covered}/{stat.occurrences}）
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function UncoveredValues({ report }: { report: CoverageReport }) {
  const uncovered = report.values.filter((v) => v.status === 'uncovered').sort((a, b) => b.count - a.count)
  return (
    <section className="flex flex-col gap-8">
      <h2 className="type-header-18 text-primary">未覆盖取值</h2>
      {uncovered.length === 0 ? (
        <p className="type-standard-14 text-secondary">没有未覆盖的取值。</p>
      ) : (
        <ul className="flex flex-col">
          {uncovered.map((v) => (
            <li key={`${v.group}|${v.key}`} className="flex flex-col gap-4 border-b border-subtle py-12">
              <div className="flex flex-wrap items-center justify-between gap-16">
                <span className="type-standard-12 text-primary">
                  {groupLabel(v.group)} · {v.key}
                </span>
                <span className="type-standard-12 text-secondary">出现 {v.count} 次</span>
              </div>
              <ul className="flex flex-col gap-2">
                {v.samples.slice(0, 3).map((s, i) => (
                  <li key={i} className="type-standard-11 text-tertiary">
                    {s.source} · {s.ref}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function AcceptedExceptions({ exceptions }: { exceptions: Decision[] }) {
  return (
    <section className="flex flex-col gap-8">
      <h2 className="type-header-18 text-primary">已登记例外</h2>
      {exceptions.length === 0 ? (
        <p className="type-standard-14 text-secondary">没有已登记的例外。</p>
      ) : (
        <ul className="flex flex-col gap-12">
          {exceptions.map((d) => (
            <li key={d.id} className="flex flex-col gap-4 border-b border-subtle py-12">
              <span className="type-standard-12 text-primary">{d.title}</span>
              <p className="type-standard-12 text-secondary">{d.summary}</p>
              <span className="type-standard-11 text-tertiary">
                覆盖 {d.values?.length ?? 0} 条取值 · 决定于 {d.decidedAt} · {d.ref}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export interface CoveragePageProps {
  /** 显式传入，不在这里对 undefined 做默认值兜底——`undefined` 就是"没有普查数据"这个状态本身，
   * 如果在这里用解构默认值兜到 latestCoverage，调用方会没有办法显式传 undefined 来测试"没有
   * 数据"这条分支（默认参数只看值是不是 undefined，不看调用方是显式传的还是压根没传）。默认取
   * 真实数据是 TokensPage.tsx 渲染这个组件时的责任，不是这个组件自己的责任。 */
  report: CoverageReport | undefined
  exceptions: Decision[]
}

export function CoveragePage({ report, exceptions }: CoveragePageProps) {
  if (!report) {
    return (
      <p className="type-standard-14 text-secondary">
        还没有普查覆盖率数据，请先运行 <code>pnpm census proxy && pnpm tokens:coverage</code>。
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-32">
      <TotalStat report={report} />
      <CategoryTable report={report} />
      <UncoveredValues report={report} />
      <AcceptedExceptions exceptions={exceptions} />
    </div>
  )
}
