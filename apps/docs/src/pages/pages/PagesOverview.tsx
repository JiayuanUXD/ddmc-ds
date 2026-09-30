// 页面总览（方案 §7.1）：页面默认状态缩小后的实时预览（iframe，进入视口才挂载、不可点内部），下方标题、
// id、状态数、骨架类型。缩放比 = 卡片宽 / 设备宽，运行时按卡片实际宽度算，不写死数值。
// 网格用总览页共用的 .docs-overview-grid（组件总览也用它：列宽下限、列距、行距都在 overview.css 里，随正文宽度减列）。
// 进入视口附近的缩略图在全站共用的预览队列里排队加载（每张都是完整的预览应用，一起开会撑爆浏览器的请求上限，见 hooks/usePreviewLoadSlot.ts）。
import { vars } from '@ddmc-ds/tokens'
import { useLayoutEffect, useState } from 'react'
import { Link } from 'react-router'
import { allPageNav, TEMPLATE_TYPE_LABELS } from '../../data/pages.js'
import type { PageNavEntry } from '../../data/pages.js'
import { useInView } from '../../hooks/useInView.js'
import { usePreviewLoadSlot } from '../../hooks/usePreviewLoadSlot.js'

function PageThumb({ id }: { id: string }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  const [scale, setScale] = useState<number>()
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

  // 进入视口附近、缩放比也量好了，就排队等加载名额；轮到了才挂载 iframe，它 load 之后（onLoad）把名额让给下一个。
  // 卸载时归还名额或取消排队
  const { granted, onLoad } = usePreviewLoadSlot(inView && measured)

  return (
    <div
      ref={ref}
      className="docs-page-thumb docs-border"
      style={{ height: measured ? `calc(${vars.layout.screen.height} * ${scale})` : vars.docs.overviewThumbnailHeight }}
    >
      {granted && (
        <iframe
          title={`页面缩略图：${id}`}
          src={`/preview.html?${new URLSearchParams({ kind: 'page', id })}`}
          tabIndex={-1}
          aria-hidden="true"
          className="docs-page-thumb-frame"
          style={{ width: vars.layout.screen.width, height: vars.layout.screen.height, transform: `scale(${scale})` }}
          onLoad={onLoad}
        />
      )}
    </div>
  )
}

function PageCard({ page }: { page: PageNavEntry }) {
  // 状态数含默认状态（最终评审 O4）：与预览页「状态」下拉的项数一致——「默认」加每个命名状态（page.json 的 states）。
  // 原来只数命名状态，没有命名状态的首页写着「0 个状态」，点进去却有「默认」可选
  const stateCount = page.stateCount + 1
  return (
    <Link to={`/pages/${page.id}`} className="docs-overview-card">
      <PageThumb id={page.id} />
      <div className="docs-overview-card-title">
        <span className="docs-text-card-title docs-fg">{page.title}</span>
        <span className="docs-text-nav docs-fg-subtle">{page.id}</span>
      </div>
      <span className="docs-text-nav docs-fg-muted">
        {stateCount} 个状态 · {TEMPLATE_TYPE_LABELS[page.templateType] ?? page.templateType}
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
