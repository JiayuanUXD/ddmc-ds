import { useLayoutEffect, useRef, useState } from 'react'

/** 固定搜索/筛选，按真实滚动距离移出券卡或促销说明；流内补偿避免商品跳动。 */
export function useGatherHeaderScroll() {
  const root = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const scroll = useRef<HTMLElement | null>(null)
  const [geometry, setGeometry] = useState({ height: 0, hidden: 0 })
  useLayoutEffect(() => {
    if (!root.current || !content.current) return
    const scroller = root.current.closest('[data-ddmc-template]')?.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')
    if (!scroller) return
    scroll.current = scroller
    const oldPadding = scroller.style.paddingTop
    const oldAnchor = scroller.style.overflowAnchor
    scroller.style.overflowAnchor = 'none'
    const update = () => {
      const height = content.current?.getBoundingClientRect().height ?? 0
      const hidden = Math.min(height, Math.max(0, scroller.scrollTop))
      scroller.style.paddingTop = `${hidden}px`
      setGeometry(previous => previous.height === height && previous.hidden === hidden ? previous : { height, hidden })
    }
    const observer = new ResizeObserver(update)
    observer.observe(content.current)
    scroller.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', update)
      scroller.style.paddingTop = oldPadding
      scroller.style.overflowAnchor = oldAnchor
      scroll.current = null
    }
  }, [])
  return { root, content, ...geometry, collapsed: geometry.height > 0 && geometry.hidden >= geometry.height, restore: () => scroll.current?.scrollTo({ top: 0, behavior: 'smooth' }) }
}
