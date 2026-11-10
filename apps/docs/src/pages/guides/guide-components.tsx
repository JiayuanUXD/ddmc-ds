// 指南正文（MDX 编译出来的组件）里换掉的元素（跟进计划 F4：D3 + L39，补充说明裁定 2、4）：
// - 二、三级标题换成 DocsHeading：带 # 锚点链接；id 是构建期 rehypeHeadingIds 按标题文字算好的（scripts/docs-plugins.ts），原样传下来。
// - 链接：站内链接（相对链接、以 / 开头的链接、只有 #锚点 的链接）走路由，不整页刷新；带 hash 的跳过去以后由外壳的 useHashScroll
//   定位到目标。相对链接按浏览器的规则相对当前地址解析（/guides/a 里的 ./b 是 /guides/b）；指向指南文件的 .md、.mdx 后缀去掉
//   （仓库里的 Markdown 互相链接常写文件名）。外链（带协议的 https:、mailto: 等，或 // 开头）原样输出，不改打开方式。
//   不带协议、但匹配不到文档站路由的站内地址（/preview.html、静态文件）也原样输出，走原生链接（F4 评审 Minor 5，路由表见 layout/routes.ts）。
// - 围栏代码（跟进计划 F5，补充说明裁定 6）：<pre><code class="language-xx"> 里的文字交给按需加载的 code/HighlightedCode.tsx，与组件页的
//   CodeBlock 同一套高亮（组件页那份 lazy 在 pages/components/CodeText.tsx，为什么不共用一个模块见 HighlightedCode.tsx）；先显示纯文本，
//   没标语言的不加载，认不出的语言、加载失败都停在纯文本。
import { Suspense, isValidElement, lazy } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import type { To } from 'react-router'
import type { HighlightedCodeProps } from '../../code/HighlightedCode.js'
import { DocsHeading, nodeText } from '../../layout/DocsHeading.js'
import { isAppRoute } from '../../layout/routes.js'

/** 解析站内地址用的假源：只借 URL 的相对路径解析规则，结果只取路径、查询、锚点 */
const BASE_ORIGIN = 'https://docs.invalid'

/** 站内链接 → 路由的目标；外链、不是路由的站内地址（或没有 href）返回 undefined */
export function internalTarget(href: string | undefined, pathname: string): To | undefined {
  if (!href || /^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('//')) return undefined
  const url = new URL(href, BASE_ORIGIN + pathname)
  const path = /^\/(?:guides|start)\//.test(url.pathname) ? url.pathname.replace(/\.mdx?$/, '') : url.pathname
  if (!isAppRoute(safeDecode(path))) return undefined
  // URL 会把中文编成百分号形式；路由里的地址与本页目录写入的一样用原文（锚点 #状态标记）
  return { pathname: safeDecode(path), search: url.search, hash: safeDecode(url.hash) }
}

/** 手写的地址里可能有不成对的 %：解不开就用编码后的原样 */
function safeDecode(value: string): string {
  try {
    return decodeURI(value)
  } catch {
    return value
  }
}

function GuideLink({ href, children, ...rest }: ComponentProps<'a'>) {
  const { pathname } = useLocation()
  const to = internalTarget(href, pathname)
  if (!to) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    )
  }
  return (
    <Link to={to} {...rest}>
      {children}
    </Link>
  )
}

function GuideH2({ id, children }: { id?: string; children?: ReactNode }) {
  return (
    <DocsHeading level={2} id={id}>
      {children}
    </DocsHeading>
  )
}

function GuideH3({ id, children }: { id?: string; children?: ReactNode }) {
  return (
    <DocsHeading level={3} id={id}>
      {children}
    </DocsHeading>
  )
}

function PlainCode({ code }: HighlightedCodeProps) {
  return <>{code}</>
}

const HighlightedCode = lazy(() => import('../../code/HighlightedCode.js').catch(() => ({ default: PlainCode })))

function GuidePre({ children, ...rest }: ComponentProps<'pre'>) {
  if (!isValidElement<{ className?: string; children?: ReactNode }>(children) || children.type !== 'code') return <pre {...rest}>{children}</pre>
  const { className, children: text } = children.props
  const code = nodeText(text)
  // MDX 编译出来的 <code> 带 class="language-xx"
  const language = /(?:^|\s)language-(\S+)/.exec(className ?? '')?.[1]
  return (
    <pre {...rest}>
      <code className={className}>
        {language ? (
          <Suspense fallback={code}>
            <HighlightedCode code={code} language={language} />
          </Suspense>
        ) : (
          code
        )}
      </code>
    </pre>
  )
}

/** 传给 MDX 组件的 components（MDX 编译出来的组件按标签名换成这里的实现） */
export const GUIDE_COMPONENTS = { a: GuideLink, h2: GuideH2, h3: GuideH3, pre: GuidePre }
