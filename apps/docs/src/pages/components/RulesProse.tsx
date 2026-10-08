// 组件页「使用规则」的正文（rules.md 经 marked 渲染成的 HTML，见 rules-markdown.ts）。跟进计划 F4（补充说明裁定 2）：进本页目录的规则标题
// （三级、降级后的四级，id 是 rules-<序号>）也带 # 锚点链接。HTML 是 dangerouslySetInnerHTML 放进去的，React 不管里面的节点，所以在 HTML
// 放好之后找出这些标题，用 portal 把 <HeadingAnchor> 渲染进每个标题的末尾（与 React 写的标题、指南的标题是同一个组件），并把标题的
// aria-label 定为标题文字（原因见 layout/DocsHeading.tsx）。HTML 换了（换组件）就重新找一遍。
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HeadingAnchor } from '../../layout/DocsHeading.js'

interface AnchorTarget {
  heading: HTMLElement
  id: string
  text: string
}

export function RulesProse({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [targets, setTargets] = useState<AnchorTarget[]>([])

  useLayoutEffect(() => {
    const headings = [...(ref.current?.querySelectorAll<HTMLElement>('h3[id], h4[id]') ?? [])]
    setTargets(
      headings.map((heading) => {
        const text = heading.textContent?.trim() ?? ''
        heading.setAttribute('aria-label', text)
        return { heading, id: heading.id, text }
      }),
    )
  }, [html])

  return (
    <>
      <div ref={ref} className="docs-prose" dangerouslySetInnerHTML={{ __html: html }} />
      {targets.map((target) => createPortal(<HeadingAnchor id={target.id} text={target.text} />, target.heading, target.id))}
    </>
  )
}
