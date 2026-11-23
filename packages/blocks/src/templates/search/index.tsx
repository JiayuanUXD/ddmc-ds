import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, NightDim, StatusBar, useDeviceScrollLocked } from '@ddmc-ds/ui'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { defineTemplate } from '../../define.js'
import { searchTemplateDef } from './search.contract.js'
import { SearchHeaderMotionContext } from './search-header-motion.js'
import { advanceSearchHeader, emptySearchHeaderHeights } from './search-header-state.js'
import type { SearchHeaderHeights, SearchHeaderStage } from './search-header-state.js'

function SearchViewport({ header, children }: { header: ReactNode; children: ReactNode }) {
  const locked = useDeviceScrollLocked()
  const [heights, setHeights] = useState<SearchHeaderHeights>(emptySearchHeaderHeights)
  const [distance, setDistance] = useState(0)
  const [fallbackHeight, setFallbackHeight] = useState(0)
  const previousTop = useRef(0)
  const surface = useRef<HTMLDivElement>(null)
  const scroll = useRef<HTMLElement>(null)
  const reset = useCallback(() => {
    previousTop.current = 0
    setDistance(0)
    if (scroll.current) scroll.current.scrollTop = 0
  }, [])
  const register = useCallback((stage: SearchHeaderStage, height: number) => {
    setHeights((current) => (current[stage] === height ? current : { ...current, [stage]: height }))
  }, [])
  useLayoutEffect(() => {
    const node = surface.current
    if (!node) return
    const measure = () => setFallbackHeight(node.getBoundingClientRect().height)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const enabled = heights.navigation === 0 && heights.sort > 0
  const limit = heights.quick + heights.search + heights.sort
  const expanded = heights.navigation + limit || fallbackHeight
  const value = useMemo(
    () => ({ distance: enabled ? Math.min(distance, limit) : 0, heights, register, reset }),
    [distance, enabled, heights, limit, register, reset],
  )
  return (
    <SearchHeaderMotionContext.Provider value={value}>
      <main
        data-search-scroll
        ref={scroll}
        className="min-h-0 flex-1 overflow-x-hidden"
        style={{
          overflowY: locked ? 'hidden' : 'auto',
          scrollbarWidth: 'none',
          overflowAnchor: 'none',
          paddingBottom: vars.layout.safeArea.bottom,
        }}
        onScroll={(event) => {
          if (event.target !== event.currentTarget) return
          const nextTop = Math.max(
            0,
            Math.min(
              event.currentTarget.scrollTop,
              event.currentTarget.scrollHeight - event.currentTarget.clientHeight,
            ),
          )
          const oldTop = previousTop.current
          if (!locked)
            setDistance((current) => (enabled ? advanceSearchHeader(current, oldTop, nextTop, limit) : 0))
          previousTop.current = nextTop
        }}
      >
        <div className="sticky top-0 h-0 z-sticky">
          <div ref={surface} data-search-header-surface className="absolute inset-x-0 top-0">
            {header}
          </div>
        </div>
        <div data-search-content style={{ paddingTop: expanded }}>
          {children}
        </div>
      </main>
    </SearchHeaderMotionContext.Provider>
  )
}
export const searchTemplate = defineTemplate({
  ...searchTemplateDef,
  render(props, slots, ctx) {
    return (
      <div
        {...ctx.markers}
        className="relative flex flex-col overflow-hidden bg-card"
        style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
      >
        <div className="shrink-0 bg-card">
          <StatusBar density={props.statusBarDensity} theme="dark" />
        </div>
        <SearchViewport header={slots.header}>{slots.content}</SearchViewport>
        {slots.footer}
        <HomeIndicator className="pointer-events-none absolute inset-x-0 bottom-0 z-sticky bg-transparent" />
        <NightDim />
      </div>
    )
  },
})
export default searchTemplate
