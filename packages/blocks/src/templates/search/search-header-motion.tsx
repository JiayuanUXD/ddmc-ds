import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { emptySearchHeaderHeights, searchHeaderHidden } from './search-header-state.js'
import type { SearchHeaderHeights, SearchHeaderStage } from './search-header-state.js'
import './search-header-motion.css'

export interface SearchHeaderMotionValue {
  distance: number
  heights: SearchHeaderHeights
  reset: () => void
  register: (stage: SearchHeaderStage, height: number) => void
}
export const SearchHeaderMotionContext = createContext<SearchHeaderMotionValue>({
  distance: 0,
  heights: emptySearchHeaderHeights,
  register: () => {},
  reset: () => {},
})
export function SearchHeaderRegion({ stage, children }: { stage: SearchHeaderStage; children: ReactNode }) {
  const { distance, heights, register } = useContext(SearchHeaderMotionContext)
  const inner = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = inner.current
    if (!node) return
    const measure = () => register(stage, node.getBoundingClientRect().height)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => {
      observer.disconnect()
      register(stage, 0)
    }
  }, [stage, register])
  const height = heights[stage]
  const hidden = searchHeaderHidden(stage, heights, distance)
  return (
    <div
      data-search-header-region={stage}
      className="ddmc-search-header-region"
      data-hidden-distance={hidden}
      inert={hidden > 0 ? true : undefined}
      aria-hidden={height > 0 && hidden >= height ? true : undefined}
      style={{
        height: height > 0 ? height - hidden : undefined,
      }}
    >
      <div ref={inner} className="ddmc-search-header-region-inner" style={{ transform: `translateY(${-hidden}px)` }}>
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
