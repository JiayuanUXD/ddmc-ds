// 代码块（方案 §5.2）：照 HeroUI——右上角复制，长代码默认折叠到 docs.code-collapsed-height，底部「展开代码」。
// 代码没超出折叠高度时不显示折叠按钮，避免「点了没反应」（P1-R11）。折叠只截断竖直方向：超长的行照样能横向滚到行尾
// （短代码没有展开按钮，只有这一条路）；被截断时底部渐隐，「展开代码」不压在看得清的字上。
// 语法高亮（跟进计划 F5，D6）：<code> 里的文字交给 CodeText.tsx，先纯文本、高亮的按需 chunk 加载完再换成高亮分段；复制按钮复制的是 code 这个原文。
// 图标（跟进计划 F2）：复制按钮里是 Gravity UI 的 copy，复制成功后换成 check（HeroUI 的代码块也是这样，1.5 秒后换回来）；「展开代码」「收起代码」
// 与 HeroUI 一样只有文字，没有图标。
import { Check, Copy } from '@gravity-ui/icons'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useCopy } from '../../hooks/useCopy.js'
import { DocsIcon } from '../../icons/DocsIcon.js'
import { CodeText } from './CodeText.js'
import { CopyStatus } from './CopyStatus.js'

export interface CodeBlockProps {
  code: string
  language: 'tsx' | 'json'
  /** 默认 true：超出折叠高度时折叠 */
  collapsible?: boolean
  /** 接在示例预览区下方时去掉上圆角 */
  attached?: boolean
}

export function CodeBlock({ code, language, collapsible = true, attached = false }: CodeBlockProps) {
  const id = useId()
  const preRef = useRef<HTMLPreElement>(null)
  const [expanded, setExpanded] = useState(!collapsible)
  const [overflowing, setOverflowing] = useState(false)
  const { state: copyState, copy } = useCopy()

  useLayoutEffect(() => {
    const pre = preRef.current
    if (collapsible && pre && !expanded) setOverflowing(pre.scrollHeight > pre.clientHeight)
  }, [code, collapsible, expanded])

  const showToggle = collapsible && (overflowing || expanded)
  return (
    <div className="docs-code-block" data-attached={attached || undefined} data-expanded={expanded} data-overflowing={(collapsible && overflowing) || undefined}>
      <button type="button" className="docs-code-copy" aria-label={copyState === 'done' ? '已复制' : copyState === 'failed' ? '复制失败' : '复制代码'} onClick={() => void copy(code)}>
        <DocsIcon icon={copyState === 'done' ? Check : Copy} size={16} />
      </button>
      <CopyStatus state={copyState} />
      <pre ref={preRef} id={id} className="docs-code docs-text-code">
        <code data-language={language}>
          <CodeText code={code} language={language} />
        </code>
      </pre>
      {showToggle && (
        <button type="button" className="docs-code-toggle docs-text-button-sm" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded((v) => !v)}>
          {expanded ? '收起代码' : '展开代码'}
        </button>
      )}
    </div>
  )
}
