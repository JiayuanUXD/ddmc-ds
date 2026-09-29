// 「用法」（方案 §5.2）：ui/biz 给引入代码；楼层与骨架给 content/pages 里的真实配置片段并注明出处，
// 没有页面在用的给通用模板。下方都放第一个示例的预览（title 固定「组件预览」）。
import type { Demo } from '@ddmc-ds/ui/contracts'
import { useEffect, useState } from 'react'
import type { NavIndexEntry } from '../../data/contracts.js'
import { CodeBlock } from './CodeBlock.js'
import { importLine } from './component-markdown.js'
import { ExamplePreview } from './ExampleCard.js'

interface BlockUsageEntry {
  file: string
  snippet: string
}

function BlockUsageSnippet({ name }: { name: string }) {
  const [usage, setUsage] = useState<BlockUsageEntry | null | undefined>(undefined)

  useEffect(() => {
    let cancelled = false
    void import('virtual:ddmc-block-usage').then((m) => {
      if (!cancelled) setUsage(m.blockUsage[name] ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [name])

  if (usage === undefined) return <p className="docs-text-body docs-fg-muted">加载中…</p>
  if (usage === null) {
    return (
      <>
        <CodeBlock code={JSON.stringify({ id: '<楼层 id>', type: name, props: {} }, null, 2)} language="json" collapsible={false} />
        <p className="docs-text-nav docs-fg-muted">目前没有页面用到它，参数见下方「API 参考」。</p>
      </>
    )
  }
  return (
    <>
      <CodeBlock code={usage.snippet} language="json" />
      <p className="docs-text-nav docs-fg-muted">
        出处：<code className="docs-inline-code">{usage.file}</code>
      </p>
    </>
  )
}

export function UsageSection({ nav, firstDemo, isTemplate }: { nav: NavIndexEntry; firstDemo: Demo | undefined; isTemplate: boolean }) {
  const line = importLine(nav.name, nav.layer)
  return (
    <div className="docs-usage">
      {line ? <CodeBlock code={line} language="tsx" collapsible={false} /> : <BlockUsageSnippet name={nav.name} />}
      {firstDemo && (
        <div className="docs-example-preview docs-example-preview-standalone">
          <ExamplePreview contractName={nav.name} demoName={firstDemo.name} isTemplate={isTemplate} title="组件预览" />
        </div>
      )}
    </div>
  )
}
