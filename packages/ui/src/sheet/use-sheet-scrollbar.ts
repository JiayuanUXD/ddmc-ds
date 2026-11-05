import { useEffect } from 'react'
import type { ReactNode, RefObject } from 'react'

/** 原生滚动驱动按可视内容比例计算高度的视觉指示器，不拦截滚轮、触摸或键盘。 */
export function useSheetScrollbar(contentRef: RefObject<HTMLDivElement | null>, trackRef: RefObject<HTMLDivElement | null>, thumbRef: RefObject<HTMLDivElement | null>, present: boolean, container: HTMLElement, children: ReactNode) {
  useEffect(() => {
    if (!present) return
    let frame = 0
    let dispose = () => {}
    const bind = () => {
      const content = contentRef.current
      const track = trackRef.current
      const thumb = thumbRef.current
      if (!content || !track || !thumb) { frame = requestAnimationFrame(bind); return }
      const update = () => {
        const range = content.scrollHeight - content.clientHeight
        track.hidden = range <= 0
        if (range <= 0) return
        thumb.style.height = `${track.clientHeight * content.clientHeight / content.scrollHeight}px`
        const progress = Math.min(1, Math.max(0, content.scrollTop / range))
        thumb.style.transform = `translateY(${progress * Math.max(0, track.clientHeight - thumb.offsetHeight)}px)`
      }
      const resize = new ResizeObserver(update)
      const observeChildren = () => {
        resize.disconnect()
        resize.observe(content)
        for (const child of content.children) resize.observe(child)
        update()
      }
      const mutation = new MutationObserver(observeChildren)
      mutation.observe(content, { childList: true, subtree: true, characterData: true })
      content.addEventListener('scroll', update, { passive: true })
      observeChildren()
      dispose = () => { resize.disconnect(); mutation.disconnect(); content.removeEventListener('scroll', update) }
    }
    bind()
    return () => { cancelAnimationFrame(frame); dispose() }
  }, [contentRef, trackRef, thumbRef, present, container, children])
}
