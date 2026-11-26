export type SearchHeaderStage = 'navigation' | 'quick' | 'search' | 'sort'
export type SearchHeaderHeights = Record<SearchHeaderStage, number>
export const emptySearchHeaderHeights: SearchHeaderHeights = { navigation: 0, quick: 0, search: 0, sort: 0 }

/** 向下浏览累计隐藏距离；向上浏览立即全部恢复。距离取实际滚动差值，不与绝对滚动位置绑定。 */
export function advanceSearchHeader(current: number, previousTop: number, nextTop: number, limit: number) {
  if (nextTop <= 0 || nextTop < previousTop) return 0
  return Math.min(limit, Math.max(0, current + nextTop - previousTop))
}
/** 顺序固定为快筛与活动按钮 → 搜索 → 排序；navigation（发现/联想页）不收起。 */
export function searchHeaderHidden(stage: SearchHeaderStage, heights: SearchHeaderHeights, distance: number) {
  const before = stage === 'quick' ? 0 : stage === 'search' ? heights.quick : heights.quick + heights.search
  return stage === 'navigation' ? 0 : Math.min(heights[stage], Math.max(0, distance - before))
}
