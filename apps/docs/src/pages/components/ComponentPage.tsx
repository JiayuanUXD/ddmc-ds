// 路由 `/components/:name`：组件详情页，各节顺序照 HeroUI 组件页（方案 §5.2）：
// 头部 → 用法 → 示例 → （Icon 专有：全部图标）→ 使用规则 → API 参考 → 设计变量。
// 重量级数据（完整契约、示例、示例代码、rules.md）按 source 懒加载（Track F 的做法），切换组件时先清空，
// 一起 setState，避免新旧数据撕裂；头部只用导航索引，立刻可用。
import type { Contract, Demo } from '@ddmc-ds/ui/contracts'
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import type { ZodRawShape } from 'zod'
import { loadContractDetail, loadDemoSources, loadDemos, loadRulesMd } from '../../data/component-loaders.js'
import { findContract, isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { ApiSection } from './ApiSection.js'
import { ComponentHeader } from './ComponentHeader.js'
import { ExampleCard } from './ExampleCard.js'
import { IconGallery } from './IconGallery.js'
import { renderRulesMarkdown } from './rules-markdown.js'
import { TokensTable } from './TokensTable.js'
import { UsageSection } from './UsageSection.js'

export interface ComponentDetail {
  contract: Contract<ZodRawShape> | undefined
  demos: Demo[]
  demoSources: Record<string, string>
  rulesMd: string | undefined
}

function useComponentDetail(nav: NavIndexEntry | undefined): ComponentDetail | undefined {
  const [detail, setDetail] = useState<ComponentDetail | undefined>(undefined)
  useEffect(() => {
    setDetail(undefined)
    if (!nav) return
    let cancelled = false
    void (async () => {
      const [contract, demos, demoSources, rulesMd] = await Promise.all([
        loadContractDetail(nav.source, nav.name),
        loadDemos(nav.source),
        loadDemoSources(nav.source),
        loadRulesMd(nav.source),
      ])
      if (!cancelled) setDetail({ contract, demos, demoSources, rulesMd })
    })()
    return () => {
      cancelled = true
    }
  }, [nav?.name, nav?.source])
  return detail
}

export function ComponentPage() {
  const { name } = useParams<{ name: string }>()
  const nav = name ? findContract(name) : undefined
  const detail = useComponentDetail(nav)
  const rulesHtml = useMemo(() => (detail?.rulesMd ? renderRulesMarkdown(detail.rulesMd) : undefined), [detail?.rulesMd])

  if (!nav) return <p className="docs-text-body docs-fg-muted">未找到组件「{name}」。</p>

  const isTemplate = isTemplateContract(nav.name)
  return (
    <article>
      {/* 换到另一个组件时 ComponentPage 不会重新挂载：按组件名重置头部，两个复制按钮的「已复制」不能带到下一个组件 */}
      <ComponentHeader key={nav.name} nav={nav} detail={detail} />
      {!detail ? (
        <p className="docs-section docs-text-body docs-fg-muted">加载中…</p>
      ) : (
        <>
          <section className="docs-section">
            <h2 id="usage" className="docs-text-h2 docs-fg">
              用法
            </h2>
            <UsageSection nav={nav} firstDemo={detail.demos[0]} isTemplate={isTemplate} />
          </section>
          <section className="docs-section">
            <h2 id="examples" className="docs-text-h2 docs-fg">
              示例
            </h2>
            {detail.demos.length === 0 ? (
              <p className="docs-text-body docs-fg-muted">该组件暂无示例。</p>
            ) : (
              detail.demos.map((demo) => (
                <div key={demo.name}>
                  <h3 id={`example-${demo.name}`} className="docs-text-h3 docs-fg">
                    {demo.label}
                  </h3>
                  <ExampleCard contractName={nav.name} demo={demo} code={detail.demoSources[demo.name] ?? ''} isTemplate={isTemplate} />
                </div>
              ))
            )}
          </section>
          {nav.name === 'Icon' && (
            <section className="docs-section">
              <h2 id="icon-gallery" className="docs-text-h2 docs-fg">
                全部图标
              </h2>
              <IconGallery />
            </section>
          )}
          <section className="docs-section">
            <h2 id="rules" className="docs-text-h2 docs-fg">
              使用规则
            </h2>
            {rulesHtml ? <div className="docs-prose" dangerouslySetInnerHTML={{ __html: rulesHtml }} /> : <p className="docs-text-body docs-fg-muted">该组件暂无使用规则文档。</p>}
          </section>
          <ApiSection contract={detail.contract} />
          <section className="docs-section">
            <h2 id="tokens" className="docs-text-h2 docs-fg">
              设计变量
            </h2>
            <TokensTable contractName={nav.name} />
          </section>
        </>
      )}
    </article>
  )
}
