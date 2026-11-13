// 一篇按需加载的 MDX/Markdown 文章（指南 `/guides/:slug`，方案 §7.2；快速入门 `/start/:slug`）：按需加载并渲染；标题交给 .docs-prose 排版，
// 二、三级标题进入本页目录。指南页（GuidePage）与快速入门页（pages/start/StartPage）只是换了文章列表、加载函数与叫法。
// 加载结果连同它是给哪篇文章加载的一起存（裁决 P32，与组件页 ComponentPage 的评审 I4、M2 同一个做法）：
// 换文章时，第一次渲染里新的 slug 配着上一篇的结果，slug 对不上就当作还没加载——不能靠 effect 里「先清空」，
// effect 在那次渲染提交之后才跑，那一帧里上一篇的正文已经挂在新文章的地址下面了。
// 加载失败（网络错误、部署新旧版本不一致导致按需文件不存在）显示「加载失败」，不停在「加载中…」。
// 正文里的链接、二三级标题换成 guide-components.tsx 里的实现（跟进计划 F4）：站内链接走路由，标题带 # 锚点链接。
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import type { GuideContent } from '../../data/guides.js'
import { GUIDE_COMPONENTS } from './guide-components.js'

export type ArticleLoader = (slug: string) => Promise<GuideContent | undefined>

interface LoadState {
  slug: string
  /** 编译好的正文；没有这篇（列表里有、文件对不上）是 null */
  content?: GuideContent | null
  failed?: boolean
}

export interface ArticlePageProps {
  /** 这一类文章的列表：地址里的 slug 不在列表里就是「未找到」 */
  articles: readonly { slug: string }[]
  load: ArticleLoader
  /** 这类文章在提示里怎么称呼，如「指南」 */
  noun: string
}

export function ArticlePage({ articles, load, noun }: ArticlePageProps) {
  const { slug = '' } = useParams<{ slug: string }>()
  const known = articles.some((a) => a.slug === slug)
  const [state, setState] = useState<LoadState>()

  useEffect(() => {
    if (!known) return
    let cancelled = false
    load(slug).then(
      (component) => {
        if (!cancelled) setState({ slug, content: component ?? null })
      },
      (error: unknown) => {
        // 留下线索，页面上说「加载失败」
        console.error(`[docs] ${noun}「${slug}」加载失败`, error)
        if (!cancelled) setState({ slug, failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [slug, known, load, noun])

  const current = state?.slug === slug ? state : undefined
  if (!known || current?.content === null) return <p className="docs-text-body docs-fg-muted">未找到{noun}「{slug}」。</p>
  if (current?.failed) {
    return (
      <p className="docs-text-body docs-fg-muted" role="alert">
        加载失败，请刷新页面重试。
      </p>
    )
  }
  const Content = current?.content
  if (!Content) return <p className="docs-text-body docs-fg-muted">加载中…</p>
  return (
    <article className="docs-prose">
      <Content components={GUIDE_COMPONENTS} />
    </article>
  )
}
