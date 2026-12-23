import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { emptySearchHeaderHeights, searchHeaderHidden, headerStops } from './search-header-state.js'
import type { SearchHeaderHeights, SearchHeaderStage } from './search-header-state.js'
import './search-header-motion.css'

export interface SearchHeaderMotionValue {
  mode?: 'standard' | 'dome'
  surfaceProgress?: number
  settlingBars?: boolean
  distance: number
  heights: SearchHeaderHeights
  reset: () => void
  register: (stage: keyof SearchHeaderHeights, height: number) => void
}
export const SearchHeaderMotionContext = createContext<SearchHeaderMotionValue>({
  distance: 0,
  heights: emptySearchHeaderHeights,
  register: () => {},
  reset: () => {},
})
export function SearchHeaderRegion({ stage, children }: { stage: SearchHeaderStage; children: ReactNode }) {
  const { mode, distance, heights, register, settlingBars } = useContext(SearchHeaderMotionContext)
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = inner.current
    if (!node) return
    const measure = () => {
      register(stage, node.getBoundingClientRect().height)
      if (stage !== 'quick') return
      const label = node.querySelector<HTMLElement>('[data-part="quick-label"]')
      const item = label?.parentElement
      const row = item?.parentElement
      // 收起时标签上下对称，保留原文字行高和横向滚动行的留白。
      const padding = (el: HTMLElement) => parseFloat(getComputedStyle(el).paddingBottom)
      register('compact', label && item && row ? label.offsetHeight + 2 * (padding(item) + padding(row)) : 0)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => {
      observer.disconnect()
      register(stage, 0)
      if (stage === 'quick') register('compact', 0)
    }
  }, [stage, register])
  const height = heights[stage] ?? 0
  const hidden = searchHeaderHidden(stage, heights, distance)
  const compact = stage === 'quick' && !!heights.compact
  const follow = !settlingBars && (mode === 'dome' || !!heights.compact)
  const offset = compact ? 0 : hidden
  const inactive = hidden > 0 && !(compact && distance >= headerStops(heights).quick)
  return (
    <div
      data-search-header-region={stage}
      className="ddmc-search-header-region"
      data-hidden-distance={hidden}
      inert={inactive ? true : undefined}
      aria-hidden={height > 0 && hidden >= height ? true : undefined}
      style={{
        height: height > 0 ? height - hidden : undefined,
        transition: follow ? 'none' : undefined,
      }}
    >
      <div ref={inner} className="ddmc-search-header-region-inner" style={{ transform: `translateY(${-offset}px)`, transition: follow ? 'none' : undefined }}>
        {children}
      </div>
    </div>
  )
}

/** 切换搜索词或页面状态时复位，排序和单双列切换不强制跳回顶部。 */
export function SearchHeaderSession({ sessionKey, children }: { sessionKey: string; children: ReactNode }) {
  const { reset } = useContext(SearchHeaderMotionContext)
  useLayoutEffect(() => reset(), [sessionKey, reset])
  return <>{children}</>
}
