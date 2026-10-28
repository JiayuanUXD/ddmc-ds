import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactElement } from 'react'
import { NOTICE_BAR_MARQUEE_HOLD_MS, NOTICE_BAR_MARQUEE_SPEED_PX_PER_S } from '../token-values.js'
import './notice-bar-marquee.css'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
/** 文字宽度与可视宽度差不超过这个值（px，取整后的量值有 1 的误差）就不算溢出 */
const OVERFLOW_TOLERANCE = 1

export interface NoticeBarTextProps {
  text: string
  /** 原来文字 span 上的全部 class（min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap、type-standard-*） */
  className: string
  style?: CSSProperties
}

/**
 * 通知条的文案区：单行；文字溢出时停顿滚动——开头停住 → 匀速滚到末尾 → 末尾停住 → 瞬间复位 → 循环
 * （2026-10-28 liujiayuan 决定，见 rules.md「决策：文案溢出时停顿滚动」）。
 *
 * - 静态（没溢出、开了「减少动态效果」、服务端渲染、首帧）：文字就是外层 span 的直接文本，省略号样式，与原来一样；
 * - 溢出：外层写 data-marquee，文字包进内层 span 并播放动画。量宽度放在 useLayoutEffect 里，浏览器画第一帧之前就切好，不会闪；
 * - 整段时长 = 2 × 首尾停顿 + 滚动距离 ÷ 速度；速度与停顿取自设计变量 notice-bar.marquee-speed / marquee-hold（暂定值，见 token-values.ts）；
 * - 容器宽度、文字、「减少动态效果」偏好任一变化都会重量；卸载或不再溢出时取消动画、断开观察，不留空转的动画。
 * - 浏览器缺 ResizeObserver / Element.animate / MediaQueryList.addEventListener 任一能力时保持静态省略号（不抛错）。
 */
export function NoticeBarText({ text, className, style }: NoticeBarTextProps): ReactElement {
  const containerRef = useRef<HTMLSpanElement>(null)
  const innerRef = useRef<HTMLSpanElement>(null)
  /** 需要滚动的距离（px）；null 表示不滚动（静态） */
  const [distance, setDistance] = useState<number | null>(null)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    // 缺浏览器能力（老 WebView 没有 ResizeObserver、Element.animate、MediaQueryList.addEventListener）时保持静态省略号，不抛错：
    // layout effect 里一抛错，没有错误边界就整页白屏，不能为了一个通知条的滚动拖垮整页（同包 Squircle.tsx 对 ResizeObserver 也这样降级）
    if (typeof ResizeObserver === 'undefined' || typeof window.matchMedia !== 'function' || typeof container.animate !== 'function') return
    const motion = window.matchMedia(REDUCED_MOTION_QUERY)
    if (typeof motion.addEventListener !== 'function') return
    const measure = () => {
      if (motion.matches) {
        setDistance(null)
        return
      }
      // 静态时文字是直接文本，scrollWidth 就是文字实际宽度；滚动时内层 inline-block 的宽度才是
      const contentWidth = innerRef.current ? innerRef.current.offsetWidth : container.scrollWidth
      const overflow = contentWidth - container.clientWidth
      setDistance(overflow > OVERFLOW_TOLERANCE ? overflow : null)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    motion.addEventListener('change', measure)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', measure)
    }
  }, [text])

  useLayoutEffect(() => {
    const inner = innerRef.current
    if (distance === null || !inner) return
    const total = 2 * NOTICE_BAR_MARQUEE_HOLD_MS + (distance / NOTICE_BAR_MARQUEE_SPEED_PX_PER_S) * 1000
    const hold = NOTICE_BAR_MARQUEE_HOLD_MS / total
    const animation = inner.animate(
      [
        { transform: 'translateX(0px)', offset: 0 },
        { transform: 'translateX(0px)', offset: hold },
        { transform: `translateX(-${distance}px)`, offset: 1 - hold },
        { transform: `translateX(-${distance}px)`, offset: 1 },
      ],
      { duration: total, iterations: Infinity, easing: 'linear' },
    )
    return () => animation.cancel()
  }, [distance])

  return (
    <span ref={containerRef} className={`notice-bar-text ${className}`} style={style} data-marquee={distance === null ? undefined : 'true'}>
      {distance === null ? (
        text
      ) : (
        <span ref={innerRef} className="notice-bar-text__inner">
          {text}
        </span>
      )}
    </span>
  )
}
