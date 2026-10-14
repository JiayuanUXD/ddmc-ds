// 示例卡片（方案 §5.2）：上方预览区（iframe，进入视口附近、并在全站共用的预览队列里排到名额才挂载），下方代码（默认折叠）。
// iframe 高度沿用原来的 postMessage 自适应机制；骨架示例固定整屏高（layout.screen.height，D-7 起 844）。
// 预览里的设备容器也跟着内容走（PreviewComponent 对非骨架示例用 DeviceProvider size="content"，设计负责人 2026-10-14）：
// 它若固定整屏高，iframe 里的文档比 iframe 高，滚轮一滚组件被滚走、出现滚动条。
// 排队的原因：每个预览都是一个完整的预览应用，高屏上一页的示例一起加载会撑爆浏览器的请求上限、留下空白（见 hooks/usePreviewLoadSlot.ts）。
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useInView } from '../../hooks/useInView.js'
import { usePreviewLoadSlot } from '../../hooks/usePreviewLoadSlot.js'
import { overlayStageProps } from '../../preview/in-place-overlays.js'
import { PREVIEW_HEIGHT_MESSAGE } from '../../preview/message.js'
import { CodeBlock } from './CodeBlock.js'

function usePreviewHeight(iframe: RefObject<HTMLIFrameElement | null>, key: string): number | undefined {
  const [height, setHeight] = useState<number>()
  useEffect(() => {
    setHeight(undefined)
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.current?.contentWindow) return
      const data = event.data as { type?: string; height?: number } | null
      if (data?.type === PREVIEW_HEIGHT_MESSAGE && typeof data.height === 'number') setHeight(data.height)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [iframe, key])
  return height
}

export interface ExamplePreviewProps {
  contractName: string
  demoName: string
  isTemplate: boolean
  /** iframe 的 title：「用法」区固定为「组件预览」，示例为「示例预览：<中文名>」 */
  title: string
}

export function ExamplePreview({ contractName, demoName, isTemplate, title }: ExamplePreviewProps) {
  const [slotRef, inView] = useInView<HTMLDivElement>()
  const { granted, onLoad } = usePreviewLoadSlot(inView)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const height = usePreviewHeight(iframeRef, `${contractName}/${demoName}`)
  const frameHeight = isTemplate ? vars.layout.screen.height : height !== undefined ? `${height}px` : vars.docs.componentPreviewMinHeight

  return (
    // 槽就是设备框（.docs-preview-device：跟着主题的画布、圆角，没有描边，见 styles/component-page.css）：宽度是设备宽度、高度是内容高度，
    // 都来自 layout.screen，不在文档站里另写设备尺寸。flexShrink: 0：预览区窄于设备宽度时槽保持设备宽度（预览区横向滚动），
    // iframe 还没挂载、槽还是空的时候也不被压窄
    <div
      ref={slotRef}
      className="docs-preview-device"
      style={{
        width: vars.layout.screen.width,
        flexShrink: 0,
        minHeight: isTemplate ? vars.layout.screen.height : vars.docs.componentPreviewMinHeight,
      }}
    >
      {granted && (
        <iframe
          ref={iframeRef}
          title={title}
          className="docs-preview-frame"
          src={`/preview.html?${new URLSearchParams({ kind: 'component', name: contractName, demo: demoName })}`}
          style={{ width: vars.layout.screen.width, height: frameHeight }}
          onLoad={onLoad}
        />
      )}
    </div>
  )
}

export interface ExampleCardProps {
  contractName: string
  demo: Demo
  code: string
  isTemplate: boolean
}

/** 没有截到代码（详情里 demoSources[示例名] 缺失或为空）时只画预览：不画空的代码面板，也不给展开、复制按钮
 * （裁决 P24）。预览区平时下面接着代码面板（没有下边框、下角是直角），这时改用「独立」的样式，自己收成完整的一块。 */
export function ExampleCard({ contractName, demo, code, isTemplate }: ExampleCardProps) {
  const hasCode = code.trim() !== ''
  return (
    <div>
      {/* 浮层（就地展示）的舞台用页面底色：data-overlay-stage，见 preview/in-place-overlays.ts 的 overlayStageProps */}
      <div className={hasCode ? 'docs-example-preview' : 'docs-example-preview docs-example-preview-standalone'} {...overlayStageProps(contractName)}>
        <ExamplePreview contractName={contractName} demoName={demo.name} isTemplate={isTemplate} title={`示例预览：${demo.label}`} />
      </div>
      {hasCode && <CodeBlock code={code} language="tsx" attached />}
    </div>
  )
}
