// 「用法」（方案 §5.2）：ui/biz 给引入代码；楼层与骨架给 content/pages 里的真实配置片段并注明出处，
// 没有页面在用的给通用模板（骨架写在页面配置的 template 字段里：页面顶层的 template，或浮层的 overlays.<名>.template；楼层是插槽里的一项）。
// 下方都放第一个示例的预览（title 固定「组件预览」）。
import type { Demo } from '@ddmc-ds/ui/contracts'
import type { BlockUsage } from 'virtual:ddmc-block-usage'
import type { NavIndexEntry } from '../../data/contracts.js'
import { CodeBlock } from './CodeBlock.js'
import { importLine } from './component-markdown.js'
import { overlayStageProps } from '../../preview/in-place-overlays.js'
import { ExamplePreview } from './ExampleCard.js'

function BlockUsageSnippet({ name, isTemplate, usage }: { name: string; isTemplate: boolean; usage: BlockUsage | undefined }) {
  if (!usage) {
    // 骨架的注册名（primary、secondary……）在构建期才有，这里拿不到，用占位，不编造
    const generic = isTemplate ? { template: { type: '<骨架的注册名>', props: {} } } : { id: '<楼层 id>', type: name, props: {} }
    return (
      <>
        <CodeBlock code={JSON.stringify(generic, null, 2)} language="json" collapsible={false} />
        <p className="docs-text-nav docs-fg-muted">
          目前没有页面用到它，{isTemplate ? '骨架写在页面配置的 template 字段里（页面顶层的 template，或浮层的 overlays.<名>.template），' : ''}参数见下方「API 参考」。
        </p>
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

export function UsageSection({
  nav,
  firstDemo,
  isTemplate,
  usage,
}: {
  nav: NavIndexEntry
  firstDemo: Demo | undefined
  isTemplate: boolean
  /** 楼层、骨架在 content/pages 里的真实用法；没有页面在用、或不是楼层与骨架时没有 */
  usage: BlockUsage | undefined
}) {
  const line = importLine(nav.name, nav.layer)
  return (
    <div className="docs-usage">
      {line ? <CodeBlock code={line} language="tsx" collapsible={false} /> : <BlockUsageSnippet name={nav.name} isTemplate={isTemplate} usage={usage} />}
      {firstDemo && (
        // 浮层（就地展示）的舞台用页面底色：data-overlay-stage，见 preview/in-place-overlays.ts 的 overlayStageProps
        <div className="docs-example-preview docs-example-preview-standalone" {...overlayStageProps(nav.name)}>
          <ExamplePreview contractName={nav.name} demoName={firstDemo.name} isTemplate={isTemplate} title="组件预览" />
        </div>
      )}
    </div>
  )
}
