// 页面总览（方案 §7.1）：页面默认状态缩小后的实时预览（iframe，进入视口才挂载、不可点内部），下方标题、
// id、状态数、骨架类型。整页预览外面是手机外壳（设计负责人 2026-10-13 加，2026-10-14 改为 iPhone 16 Pro 外观、去掉顶部的灵动岛，@ddmc-ds/ui/device-shell，
// 与页面详情、导出查看器同一个），外壳与页面一起缩放：缩放比 = 缩略区里放外壳的宽度 / 外壳宽（含两侧侧键），运行时按卡片实际宽度与外壳实际尺寸量，不写死数值。
// 缩略区没有底色、边框与留白，缩小的外壳直接放在页面底色上、与下面的标题左对齐（设计负责人 2026-10-14「去掉『页面』的白色背景」，留白是评审修复时去掉的；
// 原来是白色的预览舞台加 1px 边框、四周 --space-16，见 styles/overview.css）。
// 预览地址与页面详情一样带 shell=1（外壳上下文；2026-10-28 起状态栏不再画灵动岛、外壳内外视觉一致，地址的写法见 src/preview/page-preview-src.ts）。
// 网格用总览页共用的 .docs-overview-grid（组件总览也用它：列宽下限、列距、行距都在 overview.css 里，随正文宽度减列）。
// 进入视口附近的缩略图在全站共用的预览队列里排队加载（每张都是完整的预览应用，一起开会撑爆浏览器的请求上限，见 hooks/usePreviewLoadSlot.ts）。
import { vars } from '@ddmc-ds/tokens'
import { DeviceShell } from '@ddmc-ds/ui/device-shell'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { allPageNav, TEMPLATE_TYPE_LABELS } from '../../data/pages.js'
import type { PageNavEntry } from '../../data/pages.js'
import { useInView } from '../../hooks/useInView.js'
import { usePreviewLoadSlot } from '../../hooks/usePreviewLoadSlot.js'
import { pagePreviewSrc } from '../../preview/page-preview-src.js'

/** 外壳缩放前的尺寸（offsetWidth/offsetHeight，不受 transform 影响）与缩放比 */
interface ShellFit {
  scale: number
  width: number
  height: number
}

function PageThumb({ id }: { id: string }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  const shellRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState<ShellFit>()
  // 量到了有效的缩放比才用它：0 或负数（元素没有宽度，比如整个被藏起来了）、NaN 与无穷大（量不到外壳的尺寸）都当作还没量到
  const measured = fit !== undefined && Number.isFinite(fit.scale) && fit.scale > 0

  // 在绘制之前量好（useLayoutEffect）：缩略图第一次画出来就是最终高度，不先带着兜底高度画一帧再跳
  useLayoutEffect(() => {
    const element = ref.current
    const shell = shellRef.current?.firstElementChild
    if (!element || !(shell instanceof HTMLElement)) return
    const update = () => {
      const style = getComputedStyle(element)
      // 用带小数的宽度（getBoundingClientRect），不用取整的 clientWidth：缩略区没有留白（评审修复，2026-10-14），取整多出来的零点几像素会让外壳右沿被裁掉一点
      const available = element.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      setFit({ scale: available / shell.offsetWidth, width: shell.offsetWidth, height: shell.offsetHeight })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  // 进入视口附近、缩放比也量好了，就排队等加载名额；轮到了才挂载 iframe，它 load 之后（onLoad）把名额让给下一个。
  // 卸载时归还名额或取消排队
  const { granted, onLoad } = usePreviewLoadSlot(inView && measured)

  // 量好之前用兜底高度（组件总览的缩略图高度），外壳按原尺寸放在里面、被裁掉；量好之后缩略图高度跟着缩放后的外壳走（高度自适应，见 overview.css）。
  // 缩放用 transform（不改变布局尺寸），外面一层按缩放后的宽高占位
  return (
    <div ref={ref} className="docs-page-thumb" style={measured ? undefined : { height: vars.docs.overviewThumbnailHeight }}>
      <div className="docs-page-thumb-fit" style={measured ? { width: fit.width * fit.scale, height: fit.height * fit.scale } : undefined}>
        <div ref={shellRef} className="docs-page-thumb-shell" style={measured ? { transform: `scale(${fit.scale})` } : undefined}>
          <DeviceShell>
            <div className="docs-page-thumb-screen" style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}>
              {granted && (
                <iframe
                  title={`页面缩略图：${id}`}
                  src={pagePreviewSrc({ id, inShell: true })}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="docs-page-thumb-frame"
                  style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
                  onLoad={onLoad}
                />
              )}
            </div>
          </DeviceShell>
        </div>
      </div>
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
