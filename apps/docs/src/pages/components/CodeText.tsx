// 组件页里代码的文字部分（CodeBlock 与使用规则的围栏代码共用，跟进计划 F5）：先照原样显示纯文本，高亮的按需 chunk（code/HighlightedCode.tsx）
// 加载完再换成高亮分段；没标语言的不加载；chunk 下载失败（网络、部署新旧版本不一致）停在纯文本，不报错。指南里有同样的一份
// （pages/guides/guide-components.tsx），为什么不共用一个模块见 HighlightedCode.tsx 的说明。
import { Suspense, lazy } from 'react'
import type { HighlightedCodeProps } from '../../code/HighlightedCode.js'

function PlainCode({ code }: HighlightedCodeProps) {
  return <>{code}</>
}

const HighlightedCode = lazy(() => import('../../code/HighlightedCode.js').catch(() => ({ default: PlainCode })))

/** 围栏代码的语言：marked 输出的 <code> 带 class="language-xx" */
export function fenceLanguage(className: string | undefined): string | undefined {
  return /(?:^|\s)language-(\S+)/.exec(className ?? '')?.[1]
}

export function CodeText({ code, language }: { code: string; language: string | undefined }) {
  if (!language) return <>{code}</>
  return (
    <Suspense fallback={code}>
      <HighlightedCode code={code} language={language} />
    </Suspense>
  )
}
