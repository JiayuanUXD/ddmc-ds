// 高亮后的代码文字（跟进计划 F5：设计负责人 2026-09-30 决定 D6，代为决定 R2；补充说明裁定 3、4、6）。放在 <code> 里，按行、按记号渲染成
// <span class="docs-code-token-<类别>">，颜色在样式表里取 docs.color.code-<类别>（styles/component-page.css）。分段拼起来与原文逐字相同（换行照原样）。
//
// 这个模块连同 highlighter.ts（Shiki）是一个按需 chunk，只经 React.lazy 的动态 import() 加载：组件页（pages/components/CodeText.tsx）与指南
// （pages/guides/guide-components.tsx）各自声明一次 lazy，加载完之前、加载失败时都照原样显示纯文本。不另设一个两边共用的小模块，是为了首屏
// 入口一个字节都不涨：两组按需页面共用的模块会被拆成单独的 chunk，它的文件名就会写进首屏入口的预加载清单（实测 +77 字节）。
// 认不出的语言、高亮出错时同样是纯文本，不报错。
import { useMemo } from 'react'
import { highlight } from './highlighter.js'

export interface HighlightedCodeProps {
  code: string
  language: string
}

export default function HighlightedCode({ code, language }: HighlightedCodeProps) {
  const lines = useMemo(() => highlight(code, language), [code, language])
  if (!lines) return <>{code}</>
  return (
    <>
      {lines.map((line, lineIndex) => (
        // 行没有自己的标识，按位置作 key：代码变了会整个重算，不存在行的增删重排
        <span key={lineIndex}>
          {lineIndex > 0 && '\n'}
          {line.map((token, tokenIndex) =>
            token.kind ? (
              <span key={tokenIndex} className={`docs-code-token-${token.kind}`}>
                {token.content}
              </span>
            ) : (
              token.content
            ),
          )}
        </span>
      ))}
    </>
  )
}
