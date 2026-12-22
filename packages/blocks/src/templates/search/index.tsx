import { SearchHeaderArtwork } from '../../search-header/background.js'
import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, NightDim, StatusBar, useDeviceScrollLocked } from '@ddmc-ds/ui'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { z } from 'zod'
import type { SearchAppearance } from '../../search-appearance.js'
import type { TemplateMarkers } from '../../define.js'
import { defineTemplate } from '../../define.js'
import { searchTemplateDef } from './search.contract.js'
import { SearchHeaderMotionContext } from './search-header-motion.js'
import { advanceSearchHeader, headerStops, headerSnapTarget, emptySearchHeaderHeights } from './search-header-state.js'
import type { SearchHeaderHeights } from './search-header-state.js'

type HeaderSurfaceMotion = { offset: number; progress: number }
function SearchViewport({ header, children, appearance, onSurfaceChange }: {
  header: ReactNode; children: ReactNode; appearance?: SearchAppearance; onSurfaceChange: (value: HeaderSurfaceMotion) => void
}) {
  const locked = useDeviceScrollLocked()
  const [heights, setHeights] = useState<SearchHeaderHeights>(emptySearchHeaderHeights)
  const [distance, setDistance] = useState(0)
  const [campaignProgress, setCampaignProgress] = useState(0)
  const [settlingBars, setSettlingBars] = useState(false)
  const [fallbackHeight, setFallbackHeight] = useState(0)
  const interacting = useRef(false)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const previousTop = useRef(0)
  const reverse = useRef(false)
  const position = useRef(0)
  const surface = useRef<HTMLDivElement>(null)
  const scroll = useRef<HTMLElement>(null)
  const reset = useCallback(() => {
    clearTimeout(idleTimer.current)
    previousTop.current = position.current = 0
    setSettlingBars(false)
    setDistance(0)
    setCampaignProgress(0)
    if (scroll.current) scroll.current.scrollTop = 0
  }, [])
  const register = useCallback((stage: keyof SearchHeaderHeights, height: number) => {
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
  const domeHeight = heights.dome ?? 0
  const dome = appearance === 'dome' && domeHeight > 0
  const surfaceProgress = dome ? Math.min(distance, domeHeight) / domeHeight : campaignProgress
  const { end: limit } = headerStops(heights)
  const staged = enabled && (dome || !!heights.compact)
  const expanded = heights.navigation + heights.quick + heights.search + heights.sort + domeHeight || fallbackHeight
  useLayoutEffect(() => {
    const offset = dome ? Math.min(distance, domeHeight) : 0
    onSurfaceChange({ offset, progress: surfaceProgress })
  }, [dome, distance, domeHeight, surfaceProgress, onSurfaceChange])
  useEffect(() => () => clearTimeout(idleTimer.current), [locked, heights])
  const settle = () => {
    if (!staged || locked || interacting.current || !scroll.current) return
    const target = headerSnapTarget(position.current, heights, reverse.current)
    if (target === null) return
    // 在列表深处反向浏览时，只吸附顶栏，不移动用户正在看的商品。
    if (scroll.current.scrollTop > position.current && position.current > headerStops(heights).quick) {
      position.current = target
      setSettlingBars(true)
      setDistance(target)
      return
    }
    scroll.current.scrollTo({ top: target, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  const begin = () => { interacting.current = true; clearTimeout(idleTimer.current) }
  const finish = () => { interacting.current = false; settle() }
  const value = useMemo(
    () => ({ surfaceProgress, settlingBars, mode: dome ? 'dome' as const : 'standard' as const, distance: enabled ? Math.min(distance, limit) : 0, heights, register, reset }),
    [dome, distance, enabled, heights, limit, register, reset, settlingBars, surfaceProgress],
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
        onTouchStartCapture={begin}
        onTouchEndCapture={(event) => { if (!event.touches.length) finish() }}
        onTouchCancelCapture={finish}
        onPointerDownCapture={(event) => { if (event.pointerType === 'mouse') begin() }}
        onPointerUpCapture={(event) => { if (event.pointerType === 'mouse') finish() }}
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
          if (locked || nextTop === oldTop) return
          if (enabled && appearance?.startsWith('campaign-'))
            setCampaignProgress(Math.min(1, nextTop / heights.search))
          setSettlingBars(false)
          reverse.current = nextTop < oldTop
          position.current = enabled ? advanceSearchHeader(position.current, oldTop, nextTop, heights) : 0
          setDistance(position.current)
          previousTop.current = nextTop
          if (staged) {
            clearTimeout(idleTimer.current)
            idleTimer.current = setTimeout(settle, parseFloat(getComputedStyle(event.currentTarget).getPropertyValue('--motion-duration-normal')))
          }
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
function SearchScreen({ props, slots, markers }: {
  props: z.infer<typeof searchTemplateDef.props>; slots: Record<string, ReactNode>; markers: TemplateMarkers
}) {
  const [motion, setMotion] = useState<HeaderSurfaceMotion>({ offset: 0, progress: 0 })
  const onSurfaceChange = useCallback((next: HeaderSurfaceMotion) => setMotion(previous => previous.offset === next.offset && previous.progress === next.progress ? previous : next), [])
  const dome = props.appearance === 'dome'
  const lightArtwork = props.appearance === 'campaign-light' && motion.progress < 0.5
  const normalSurface = motion.progress === 1
  const inverse = (dome || props.appearance === 'campaign-dark') && motion.progress < 0.5
  return (
    <div
      {...markers}
      className="relative flex flex-col overflow-hidden bg-page"
      style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
    >
      <div data-part="search-status-surface" className="relative shrink-0 bg-card" style={lightArtwork ? { '--color-text-primary': vars.searchHeader.lightInk } as CSSProperties : undefined}>
        <SearchHeaderArtwork appearance={normalSurface ? 'plain' : props.appearance ?? 'plain'} imageSrc={props.headerImage} statusBarOnly offset={motion.offset} maskProgress={motion.progress} />
        <StatusBar className="relative" density={props.statusBarDensity} theme={inverse ? 'light' : 'dark'} />
      </div>
      <SearchViewport header={slots.header} appearance={props.appearance} onSurfaceChange={onSurfaceChange}>{slots.content}</SearchViewport>
      {slots.footer}
      <HomeIndicator className="pointer-events-none absolute inset-x-0 bottom-0 z-sticky bg-transparent" />
      <NightDim />
    </div>
  )
}
export const searchTemplate = defineTemplate({
  ...searchTemplateDef,
  render: (props, slots, ctx) => <SearchScreen props={props} slots={slots} markers={ctx.markers} />,
})
export default searchTemplate
