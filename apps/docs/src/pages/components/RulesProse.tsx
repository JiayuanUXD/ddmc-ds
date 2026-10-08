// 组件页「使用规则」的正文（rules.md 经 marked 渲染成的 HTML，见 rules-markdown.ts）。跟进计划 F4（补充说明裁定 2）：进本页目录的规则标题
// （三级、降级后的四级，id 是 rules-<序号>）也带 # 锚点链接。HTML 是 dangerouslySetInnerHTML 放进去的，React 不管里面的节点，所以在 HTML
// 放好之后找出这些标题，用 portal 把 <HeadingAnchor> 渲染进每个标题的末尾（与 React 写的标题、指南的标题是同一个组件），并把标题的
// aria-label 定为标题文字（原因见 layout/DocsHeading.tsx）。HTML 换了（换组件）就重新找一遍。
// 围栏代码（跟进计划 F5，补充说明裁定 6）同样的做法：marked 输出 <pre><code class="language-xx">，记下原文与语言、清空，再用 portal 把
// CodeText.tsx 渲染进去，与 CodeBlock、指南的围栏代码同一套高亮；没标语言或认不出的语言照原样是纯文本。
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { HeadingAnchor } from '../../layout/DocsHeading.js'
import { CodeText, fenceLanguage } from './CodeText.js'

interface AnchorTarget {
  heading: HTMLElement
  id: string
  text: string
}

/** 已经清空、交给 portal 的 <code> 的原文：同一份 HTML 上 effect 再跑一次（开发模式的 StrictMode 会先撤再挂一次）时从这里取，不读已清空的 DOM */
const originalCode = new WeakMap<Element, string>()

interface CodeTarget {
  element: HTMLElement
  code: string
  language: string
}

export function RulesProse({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [targets, setTargets] = useState<AnchorTarget[]>([])
  const [codeTargets, setCodeTargets] = useState<CodeTarget[]>([])

  useLayoutEffect(() => {
    const headings = [...(ref.current?.querySelectorAll<HTMLElement>('h3[id], h4[id]') ?? [])]
    setTargets(
      headings.map((heading) => {
        const text = heading.textContent?.trim() ?? ''
        heading.setAttribute('aria-label', text)
        return { heading, id: heading.id, text }
      }),
    )
    const codes = [...(ref.current?.querySelectorAll<HTMLElement>('pre > code') ?? [])].flatMap((element) => {
      const language = fenceLanguage(element.className)
      if (!language) return []
      // 只在第一次清空：再跑一次时里面已经是 portal 渲染的分段，归 React 管，不能再动
      if (!originalCode.has(element)) {
        originalCode.set(element, element.textContent ?? '')
        element.textContent = ''
      }
      return [{ element, code: originalCode.get(element)!, language }]
    })
    setCodeTargets(codes)
  }, [html])

  return (
    <>
      <div ref={ref} className="docs-prose" dangerouslySetInnerHTML={{ __html: html }} />
      {targets.map((target) => createPortal(<HeadingAnchor id={target.id} text={target.text} />, target.heading, target.id))}
      {codeTargets.map((target, index) => createPortal(<CodeText code={target.code} language={target.language} />, target.element, `code-${index}`))}
    </>
  )
}
