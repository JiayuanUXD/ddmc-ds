export type SearchHeaderStage = 'navigation' | 'quick' | 'search' | 'sort' | 'dome'
export type SearchHeaderHeights = Record<Exclude<SearchHeaderStage, 'dome'>, number> & {
  dome?: number
  compact?: number
}
export const emptySearchHeaderHeights: SearchHeaderHeights = { navigation: 0, quick: 0, search: 0, sort: 0 }

/** 前两段与商品首行的绝对位置绑定。只有搜索和排序可以在商品列表深处单独带回。 */
export function headerStops(heights: SearchHeaderHeights) {
  const dome = heights.dome ?? 0
  const compact = heights.compact ?? 0
  const quick = dome + heights.quick - compact
  return { dome, quick, end: quick + heights.search + heights.sort }
}

export function advanceSearchHeader(current: number, previousTop: number, nextTop: number, heights: SearchHeaderHeights) {
  const { quick, end } = headerStops(heights)
  if (!heights.compact && !heights.dome) {
    return nextTop < previousTop ? 0 : Math.min(end, Math.max(0, current + nextTop - previousTop))
  }
  if (nextTop <= quick) return Math.max(0, nextTop)
  return Math.min(end, nextTop, Math.max(quick, current + nextTop - previousTop))
}

export function searchHeaderHidden(stage: SearchHeaderStage, heights: SearchHeaderHeights, distance: number) {
  const { dome, quick } = headerStops(heights)
  switch (stage) {
    case 'navigation': return 0
    case 'dome': return Math.min(dome, distance)
    case 'quick': return Math.max(0, Math.min(quick, distance) - dome)
    case 'search': return Math.min(heights.search, Math.max(0, distance - quick))
    case 'sort': return Math.min(heights.sort, Math.max(0, distance - quick - heights.search))
  }
}

/** 上下两个方向均以本段行程的一半为吸附界线。 */
export function headerSnapTarget(distance: number, heights: SearchHeaderHeights, reverse: boolean) {
  const { dome, quick, end } = headerStops(heights)
  if (distance <= 0) return null
  let start = 0
  for (const stop of [dome, quick, end]) {
    if (distance === stop) return null
    if (distance < stop) {
      const middle = (start + stop) / 2
      return distance > middle || (distance === middle && !reverse) ? stop : start
    }
    start = stop
  }
  return null
}
