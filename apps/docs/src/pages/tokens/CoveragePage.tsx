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
import { EXCEPTION_NOTES } from '../../data/exception-notes.js'
import { DocsHeading } from '../../layout/DocsHeading.js'

function ratioText(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`
}

function TotalStat({ report }: { report: CoverageReport }) {
  return (
    <section className="flex flex-col gap-8">
      <DocsHeading level={2} className="type-header-18 docs-fg">总覆盖率</DocsHeading>
      <p className="type-standard-14 docs-fg-muted">
        普查目录 {report.census} · 生成于 {report.generatedAt}
      </p>
      <p className="type-header-24 docs-fg-accent">{ratioText(report.total.ratio)}</p>
      <p className="type-standard-12 docs-fg-subtle">
        共 {report.total.occurrences} 次出现，覆盖 {report.total.covered} 次
      </p>
    </section>
  )
}

/** final-fix-D（D4，I4/I5）：紧跟在总覆盖率后面展示按层级（归属）拆分的数字，以及排除阶段 2 新增
 * 组件层变量credit后更保守的覆盖率——此前 byTier/coverageWithoutPhase2Components 两个字段已经在
 * 共享接口 C 里、也进了覆盖率报告，但文档站从来没有渐染过，只能靠 coverage.md 里的文字报告才看到。 */
function TierBreakdown({ report }: { report: CoverageReport }) {
  const { byTier } = report
  const rows: { label: string; count: number }[] = [
    { label: '语义变量', count: byTier.semantic },
    { label: '阶段 1 已有组件层变量', count: byTier.componentPhase1 },
    { label: '阶段 2 新增组件层变量', count: byTier.componentPhase2 },
    { label: '已登记例外', count: byTier.exception },
  ]
  return (
    <section className="flex flex-col gap-8">
      <DocsHeading level={2} className="type-header-18 docs-fg">按层级（归属）</DocsHeading>
      <ul className="flex flex-wrap gap-16">
        {rows.map((r) => (
          <li key={r.label} className="flex flex-col gap-2">
            <span className="type-standard-11 docs-fg-subtle">{r.label}</span>
            <span className="type-standard-14 docs-fg">{r.count} 次</span>
          </li>
        ))}
      </ul>
      <p className="type-standard-12 docs-fg-muted">
        排除阶段 2 新增组件层变量后的覆盖率：<span className="docs-fg">{ratioText(report.coverageWithoutPhase2Components)}</span>
        ——这批变量还没有对应的真实组件实现，这个数字比总覆盖率更保守，回答「如果暂不计入这批变量的归属，覆盖率还有多少」。
      </p>
    </section>
  )
}

/** final-fix-D（D4，I4/I5）：代理普查的范围局限说明——数据来源、取材偏向、待重跑 REST 普查，与
 * tools/figma/src/report-coverage.ts 的 scopeParagraph() 是同一份说明在文档站的镜像展示，避免只看
 * 网页的人看不到 coverage.md 开头那段范围局限文字，把 99.7%/99.3% 这类数字误当成全链路的真实
 * 覆盖率。这里不区分代理/REST 普查来源（文档站目前只会有代理普查数据），固定展示代理普查的措辞。 */
function ScopeCaveat() {
  return (
    <section className="flex flex-col gap-8 rounded-8 docs-bg-muted p-12">
      <DocsHeading level={2} className="type-header-18 docs-fg">数据范围说明</DocsHeading>
      <p className="type-standard-12 docs-fg-muted">
        本报告基于<strong className="docs-fg">代理普查</strong>：阶段 0 的 Figma REST 普查依赖的个人访问令牌至今未到位，
        数据来源为 Figma 设计上下文导出，加上一批组件/楼层源码的静态扫描结果（扫描结果随普查目录一起提交）。
      </p>
      <p className="type-standard-12 docs-fg-muted">
        <strong className="docs-fg">范围局限</strong>：取材以<strong className="docs-fg">商品详情</strong>页下半部楼层与其中用到的业务组件、原子组件为主，
        不是全链路 54 屏的完整普查，全链路页面里没有出现在这些楼层的取值不在本报告覆盖范围内。
      </p>
      <p className="type-standard-12 docs-fg-muted">
        设计负责人的 Figma 令牌到位后，应改用 <strong className="docs-fg">REST</strong> 普查重新计算（命令本身不变），
        届时覆盖率可能下降，差额进入下一批待确认项。
      </p>
    </section>
  )
}

/** final-fix-D（D4，I4/I5）：计数口径——与 report-coverage.ts renderCoverageMarkdown() 的「计数口径」
 * 小节同一份说明，文档站的镜像展示。 */
function CountingCaveat() {
  return (
    <section className="flex flex-col gap-8">
      <DocsHeading level={2} className="type-header-18 docs-fg">计数口径</DocsHeading>
      <ul className="flex flex-col gap-6">
        <li className="type-standard-12 docs-fg-muted">
          <strong className="docs-fg">计数颗粒度</strong>：出现次数按「代码位置」计——设计上下文遇到复用的组件/楼层结构时同一处只记一次，
          源码扫描结果按静态扫描到的「行」计，同一行只算一次，不区分运行时会渲染多少次。
        </li>
        <li className="type-standard-12 docs-fg-muted">
          <strong className="docs-fg">重复计数</strong>：设计上下文与源码扫描是两个独立来源，同一个真实设计决策如果两边都能扫到，会被各计一次，
          等设计负责人的 Figma 令牌到位、改用单一的 REST 普查后才会消失。
        </li>
        <li className="type-standard-12 docs-fg-muted">
          <strong className="docs-fg">跳过与无法解析的取值</strong>：省略角度或写法本身无法识别的渐变会被计入分母、按未覆盖处理，
          但「设计里全部渐变有多少被覆盖」与「能解析的渐变里有多少被覆盖」仍有差异，见下方清单里的「已跳过」条目。
        </li>
      </ul>
    </section>
  )
}

function CategoryTable({ report }: { report: CoverageReport }) {
  const categories = Object.keys(CATEGORY_LABELS) as CoverageCategory[]
  return (
    <section className="flex flex-col gap-8">
      <DocsHeading level={2} className="type-header-18 docs-fg">分类覆盖率</DocsHeading>
      <div className="flex flex-col">
        {categories.map((category) => {
          const stat = report.byCategory[category]
          return (
            <div key={category} className="flex flex-wrap items-center justify-between gap-16 border-b docs-border py-8">
              <span className="type-standard-12 docs-fg">{CATEGORY_LABELS[category]}</span>
              <span className="type-standard-12 docs-fg-muted">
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
      <DocsHeading level={2} className="type-header-18 docs-fg">未覆盖取值</DocsHeading>
      {uncovered.length === 0 ? (
        <p className="type-standard-14 docs-fg-muted">没有未覆盖的取值。</p>
      ) : (
        <ul className="flex flex-col">
          {uncovered.map((v) => (
            <li key={`${v.group}|${v.key}`} className="flex flex-col gap-4 border-b docs-border py-12">
              <div className="flex flex-wrap items-center justify-between gap-16">
                <span className="type-standard-12 docs-fg">
                  {groupLabel(v.group)} · {v.key}
                </span>
                <span className="type-standard-12 docs-fg-muted">出现 {v.count} 次</span>
              </div>
              <ul className="flex flex-col gap-2">
                {v.samples.filter((s) => !isCodeLocation(s.ref)).slice(0, 3).map((s, i) => (
                  <li key={i} className="type-standard-11 docs-fg-subtle">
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

const DECISION_STATUS_LABELS: Record<Decision['status'], string> = { accepted: '已接受', rejected: '已推翻', modified: '已修改' }

/** 已登记例外（解耦修复轮 1，评审 I-4）：例外是治理记录，标题、摘要等原文属于历史记录，页面上不渲染；
 * 这里显示例外 id、取值、状态，说明用文档站自己的数据（data/exception-notes.ts，按 id 对应），并写明来源。 */
function AcceptedExceptions({ exceptions }: { exceptions: Decision[] }) {
  return (
    <section className="flex flex-col gap-8">
      <DocsHeading level={2} className="type-header-18 docs-fg">已登记例外</DocsHeading>
      {exceptions.length === 0 ? (
        <p className="type-standard-14 docs-fg-muted">没有已登记的例外。</p>
      ) : (
        <ul className="flex flex-col gap-12">
          {exceptions.map((d) => (
            <li key={d.id} className="flex flex-col gap-4 border-b docs-border py-12">
              <code className="type-standard-12 docs-fg">{d.id}</code>
              <p className="type-standard-12 docs-fg-muted">{EXCEPTION_NOTES[d.id] ?? '文档站还没有这条例外的说明，详见治理记录。'}</p>
              {d.values && d.values.length > 0 && (
                <ul className="flex flex-wrap gap-x-12 gap-y-4">
                  {d.values.map((v) => (
                    <li key={`${v.group}-${v.key}`} className="type-standard-11 docs-fg-subtle">
                      [{groupLabel(v.group)}] {v.key}
                    </li>
                  ))}
                </ul>
              )}
              <span className="type-standard-11 docs-fg-subtle">
                {DECISION_STATUS_LABELS[d.status]} · 覆盖 {d.values?.length ?? 0} 条取值 · 决定于 {d.decidedAt} · 来源：治理记录 governance/decisions/phase-{d.phase}.json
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

/** 普查当时的源码扫描样本记的是另一个代码仓库里的文件路径（如「src/…/index.tsx / 第46行」）。本仓库与它不再有关系
 * （设计负责人 2026-10-09），页面上不展示这类代码位置，只展示设计稿里的出现位置；已提交的普查数据原样保留。 */
function isCodeLocation(ref: string): boolean {
  return /(^|\s)src\/\S+\.(?:[jt]sx?|css)\b/.test(ref)
}

export function CoveragePage({ report, exceptions }: CoveragePageProps) {
  if (!report) {
    return (
      <p className="type-standard-14 docs-fg-muted">
        还没有普查覆盖率数据，请先运行 <code>pnpm census proxy && pnpm tokens:coverage</code>。
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-32">
      <ScopeCaveat />
      <TotalStat report={report} />
      <TierBreakdown report={report} />
      <CategoryTable report={report} />
      <UncoveredValues report={report} />
      <AcceptedExceptions exceptions={exceptions} />
      <CountingCaveat />
    </div>
  )
}
