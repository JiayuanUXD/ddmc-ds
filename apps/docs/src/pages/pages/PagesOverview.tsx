// 页面总览（方案 §7.1）：页面默认状态缩小后的实时预览（iframe，进入视口才挂载、不可点内部），下方标题、
// id、状态数、骨架类型。缩放比 = 卡片宽 / 设备宽，运行时按卡片实际宽度算，不写死数值。
// 网格用总览页共用的 .docs-overview-grid（组件总览也用它：列宽下限、列距、行距都在 overview.css 里，随正文宽度减列）。
// 进入视口附近的缩略图排队加载，同时加载的不超过 MAX_LOADING_THUMBNAILS 张（每张都是完整的预览应用，一起开会撑爆浏览器的请求上限）。
import { vars } from '@ddmc-ds/tokens'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { allPageNav, TEMPLATE_TYPE_LABELS } from '../../data/pages.js'
import type { PageNavEntry } from '../../data/pages.js'
import { useInView } from '../../hooks/useInView.js'
import { createLoadQueue } from './load-queue.js'

/** 同时加载的缩略图上限。缩略图是完整的预览应用：大屏上 6、7 张一起开，开发服务器与生产构建上都实测有请求因资源不足失败、
 * 后面几张留下空白（见 load-queue.ts）；开发服务器上 3 张一起开没有失败，取 2 留出余量——进入视口附近的缩略图按先后顺序两张两张地加载。 */
const MAX_LOADING_THUMBNAILS = 2
const thumbnailLoads = createLoadQueue(MAX_LOADING_THUMBNAILS)

function PageThumb({ id }: { id: string }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  const [scale, setScale] = useState<number>()
  const [turn, setTurn] = useState(false)
  const releaseTurn = useRef<() => void>(undefined)
  // 量到了有效的缩放比才用它：0（元素没有宽度，比如整个被藏起来了）、NaN（读不到设备宽度）都当作还没量到，
  // 不能让 `scale && …` 把一个 0 渲染成文字
  const measured = scale !== undefined && scale > 0

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const screenWidth = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--layout-screen-width'))
    const update = () => setScale(element.clientWidth / screenWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  // 进入视口附近、缩放比也量好了，就排队等加载名额；轮到了才挂载 iframe，它 load 之后（onLoad）把名额让给下一张。
  // 卸载时归还名额或取消排队
  const wantsFrame = inView && measured
  useEffect(() => {
    if (!wantsFrame) return
    const release = thumbnailLoads.enqueue(() => setTurn(true))
    releaseTurn.current = release
    return release
  }, [wantsFrame])

  return (
    <div
      ref={ref}
      className="docs-page-thumb docs-border"
      style={{ height: measured ? `calc(${vars.layout.screen.height} * ${scale})` : vars.docs.overviewThumbnailHeight }}
    >
      {turn && measured && (
        <iframe
          title={`页面缩略图：${id}`}
          src={`/preview.html?${new URLSearchParams({ kind: 'page', id })}`}
          tabIndex={-1}
          aria-hidden="true"
          className="docs-page-thumb-frame"
          style={{ width: vars.layout.screen.width, height: vars.layout.screen.height, transform: `scale(${scale})` }}
          onLoad={() => releaseTurn.current?.()}
        />
      )}
    </div>
  )
}

function PageCard({ page }: { page: PageNavEntry }) {
  return (
    <Link to={`/pages/${page.id}`} className="docs-overview-card">
      <PageThumb id={page.id} />
      <div className="docs-overview-card-title">
        <span className="docs-text-card-title docs-fg">{page.title}</span>
        <span className="docs-text-nav docs-fg-subtle">{page.id}</span>
      </div>
      <span className="docs-text-nav docs-fg-muted">
        {page.stateCount} 个状态 · {TEMPLATE_TYPE_LABELS[page.templateType] ?? page.templateType}
      </span>
    </Link>
  )
}

export function PagesOverview() {
  return (
    <div>
      <h1 className="docs-text-h1 docs-fg">全部页面</h1>
      <p className="docs-page-lead docs-text-body docs-fg-muted">用页面配置搭出来的完整页面，点卡片进入预览，可以切换状态。</p>
      <section className="docs-overview-section">
        <div className="docs-overview-grid">
          {allPageNav.map((page) => (
            <PageCard key={page.id} page={page} />
          ))}
        </div>
      </section>
    </div>
  )
}
