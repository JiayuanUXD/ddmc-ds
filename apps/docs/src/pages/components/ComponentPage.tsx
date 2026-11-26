// 路由 `/components/:name`：组件详情页，各节顺序照 HeroUI 组件页（方案 §5.2）：
// 头部 → 用法 → 示例 → （Icon 专有：全部图标）→ 使用规则 → API 参考 → 设计变量。
// 重量级数据（完整契约、示例、示例代码、rules.md、楼层与骨架的真实用法）按 source 懒加载（Track F 的做法），一起到齐一起显示；
// 头部只用导航索引，立刻可用。
import type { Contract, Demo } from '@ddmc-ds/ui/contracts'
import type { BlockUsage } from 'virtual:ddmc-block-usage'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import type { ZodRawShape } from 'zod'
import { loadBlockUsage, loadContractDetail, loadDemoSources, loadDemos, loadRulesMd } from '../../data/component-loaders.js'
import { findContract, isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { ApiSection } from './ApiSection.js'
import { ComponentHeader } from './ComponentHeader.js'
import { ExampleCard } from './ExampleCard.js'
import { IconGallery } from './IconGallery.js'
import { renderRulesMarkdown } from './rules-markdown.js'
import { RulesProse } from './RulesProse.js'
import { TokensTable } from './TokensTable.js'
import { UsageSection } from './UsageSection.js'

const FrenzyReviewPanel = lazy(() => import('./FrenzyReviewPanel.js'))

const FrenzyStateMatrix = lazy(() => import('./FrenzyStateMatrix.js'))

export interface ComponentDetail {
  contract: Contract<ZodRawShape> | undefined
  demos: Demo[]
  demoSources: Record<string, string>
  rulesMd: string | undefined
  /** 楼层、骨架在 content/pages 里的真实用法（页面的「用法」与「复制为 Markdown」共用）；ui、biz 或没有页面在用时没有 */
  usage: BlockUsage | undefined
}

export type ComponentDetailLoader = (nav: NavIndexEntry) => Promise<ComponentDetail>

async function loadComponentDetail(nav: NavIndexEntry): Promise<ComponentDetail> {
  const [contract, demos, demoSources, rulesMd, usage] = await Promise.all([
    loadContractDetail(nav.source, nav.name),
    loadDemos(nav.source),
    loadDemoSources(nav.source),
    loadRulesMd(nav.source),
    // 楼层与骨架才有页面在用；用法索引按需加载，ui、biz 页不下载它
    nav.layer === 'block' ? loadBlockUsage(nav.name) : undefined,
  ])
  return { contract, demos, demoSources, rulesMd, usage }
}

/** 加载结果连同它是给哪个组件加载的一起存：换组件时，第一次渲染里新 nav 配着上一个组件的结果，名字对不上就当作还没加载。
 * 不能靠 effect 里「先清空」——effect 在那一次渲染提交之后才跑，那一帧里旧内容还挂在新组件的头部下面：外壳的锚点滚动
 * （useHashScroll）会在旧内容里找到同名锚点、滚过去，随后内容被清空、新内容到齐后没人再滚一次（评审 I4：后退回带 # 的地址）。
 * 也不用给路由元素加 key 整页重挂：外壳、本页目录、锚点滚动的监听都留在原处，只有数据按名字对号。 */
interface LoadState {
  name: string
  detail?: ComponentDetail
  failed?: boolean
}

function useComponentDetail(nav: NavIndexEntry | undefined, load: ComponentDetailLoader): { detail: ComponentDetail | undefined; failed: boolean } {
  const [state, setState] = useState<LoadState>()
  useEffect(() => {
    if (!nav) return
    let cancelled = false
    load(nav).then(
      (detail) => {
        if (!cancelled) setState({ name: nav.name, detail })
      },
      (error: unknown) => {
        // 加载失败（网络错误、部署新旧版本不一致导致按需文件不存在）：留下线索，页面上说「加载失败」，不停在「加载中…」
        console.error(`[docs] 组件「${nav.name}」的详情加载失败`, error)
        if (!cancelled) setState({ name: nav.name, failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [nav?.name, nav?.source, load])
  const current = state?.name === nav?.name ? state : undefined
  return { detail: current?.detail, failed: current?.failed === true }
}

/** `load` 只给测试换掉加载函数用（模拟加载失败）；路由里渲染的 <ComponentPage /> 不传，走真实的按需加载 */
export function ComponentPage({ load = loadComponentDetail }: { load?: ComponentDetailLoader } = {}) {
  const { name } = useParams<{ name: string }>()
  const [params] = useSearchParams()
  const others = name === 'FrenzyProductCard' && params.get('tab') === 'others'
  const nav = name ? findContract(name) : undefined
  const { detail, failed } = useComponentDetail(nav, load)
  const rulesHtml = useMemo(() => (detail?.rulesMd ? renderRulesMarkdown(detail.rulesMd) : undefined), [detail?.rulesMd])

  if (!nav) return <p className="docs-text-body docs-fg-muted">未找到组件「{name}」。</p>

  const isTemplate = isTemplateContract(nav.name)
  return (
    <article>
      {/* 头部里两个复制按钮的「已复制」要在换组件时立刻清掉（不等它自己回到初始状态）：按组件名重置 */}
      <ComponentHeader key={nav.name} nav={nav} detail={detail} />
      {nav.name === 'FrenzyProductCard' && <nav aria-label="疯抢模块页签" className="docs-link-chips docs-section">
        <Link className="docs-link-chip docs-text-label" aria-current={!others ? 'page' : undefined} to="?tab=cards#state-matrix">商卡状态</Link>
        <Link className="docs-link-chip docs-text-label" aria-current={others ? 'page' : undefined} to="?tab=others#frenzy-review">其他组件与楼层</Link>
      </nav>}
      {others ? <Suspense fallback={<p>加载组件与楼层…</p>}><FrenzyReviewPanel /></Suspense> : !detail ? (
        failed ? (
          <p className="docs-section docs-text-body docs-fg-muted" role="alert">
            加载失败，请刷新页面重试。
          </p>
        ) : (
          <p className="docs-section docs-text-body docs-fg-muted">加载中…</p>
        )
      ) : (
        <>
          <section className="docs-section">
            <DocsHeading level={2} id="usage" className="docs-text-h2 docs-fg">
              用法
            </DocsHeading>
            <UsageSection nav={nav} firstDemo={detail.demos[0]} isTemplate={isTemplate} usage={detail.usage} />
          </section>
          <section className="docs-section">
            <DocsHeading level={2} id="examples" className="docs-text-h2 docs-fg">
              示例
            </DocsHeading>
            {nav.name === 'FrenzyProductCard' && <><DocsHeading level={3} id="state-matrix" className="docs-text-h3 docs-fg">商卡状态对照</DocsHeading><Suspense fallback={<p>加载状态对照…</p>}><FrenzyStateMatrix /></Suspense></>}
            {nav.name === 'FrenzyProductCard' ? <details><summary className="docs-text-h3 docs-fg">详细用法与单项示例</summary>{detail.demos.map(demo => <div key={demo.name}><div id={`example-${demo.name}`} className="docs-text-h3 docs-fg">{demo.label}</div><ExampleCard contractName={nav.name} demo={demo} code={detail.demoSources[demo.name] ?? ''} isTemplate={isTemplate} /></div>)}</details> : detail.demos.length === 0 ? (
              <p className="docs-text-body docs-fg-muted">该组件暂无示例。</p>
            ) : (
              detail.demos.map((demo) => (
                <div key={demo.name}>
                  <DocsHeading level={3} id={`example-${demo.name}`} className="docs-text-h3 docs-fg">
                    {demo.label}
                  </DocsHeading>
                  <ExampleCard contractName={nav.name} demo={demo} code={detail.demoSources[demo.name] ?? ''} isTemplate={isTemplate} />
                </div>
              ))
            )}
          </section>
          {nav.name === 'Icon' && (
            <section className="docs-section">
              <DocsHeading level={2} id="icon-gallery" className="docs-text-h2 docs-fg">
                全部图标
              </DocsHeading>
              <IconGallery />
            </section>
          )}
          <section className="docs-section">
            <DocsHeading level={2} id="rules" className="docs-text-h2 docs-fg">
              使用规则
            </DocsHeading>
            {rulesHtml ? <RulesProse html={rulesHtml} /> : <p className="docs-text-body docs-fg-muted">该组件暂无使用规则文档。</p>}
          </section>
          <ApiSection contract={detail.contract} />
          <section className="docs-section">
            <DocsHeading level={2} id="tokens" className="docs-text-h2 docs-fg">
              设计变量
            </DocsHeading>
            <TokensTable contractName={nav.name} />
          </section>
        </>
      )}
    </article>
  )
}
