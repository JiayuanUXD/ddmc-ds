// 路由 `/guides/:slug`（方案 §7.2）：按需加载并渲染一篇指南；标题交给 .docs-prose 排版，二、三级标题进入本页目录。
// 加载结果连同它是给哪篇指南加载的一起存（裁决 P32，与组件页 ComponentPage 的评审 I4、M2 同一个做法）：
// 换指南时，第一次渲染里新的 slug 配着上一篇的结果，slug 对不上就当作还没加载——不能靠 effect 里「先清空」，
// effect 在那次渲染提交之后才跑，那一帧里上一篇的正文已经挂在新指南的地址下面了。
// 加载失败（网络错误、部署新旧版本不一致导致按需文件不存在）显示「加载失败」，不停在「加载中…」。
// 正文里的链接、二三级标题换成 guide-components.tsx 里的实现（跟进计划 F4）：站内链接走路由，标题带 # 锚点链接。
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { allGuides, loadGuide } from '../../data/guides.js'
import type { GuideContent } from '../../data/guides.js'
import { GUIDE_COMPONENTS } from './guide-components.js'

export type GuideLoader = (slug: string) => Promise<GuideContent | undefined>

interface LoadState {
  slug: string
  /** 编译好的指南正文；没有这篇（列表里有、文件对不上）是 null */
  content?: GuideContent | null
  failed?: boolean
}

/** `load` 只给测试换掉加载函数用（模拟加载失败、控制加载时机）；路由里渲染的 <GuidePage /> 不传，走真实的按需加载 */
export function GuidePage({ load = loadGuide }: { load?: GuideLoader } = {}) {
  const { slug = '' } = useParams<{ slug: string }>()
  const known = allGuides.some((g) => g.slug === slug)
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
        console.error(`[docs] 指南「${slug}」加载失败`, error)
        if (!cancelled) setState({ slug, failed: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [slug, known, load])

  const current = state?.slug === slug ? state : undefined
  if (!known || current?.content === null) return <p className="docs-text-body docs-fg-muted">未找到指南「{slug}」。</p>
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
