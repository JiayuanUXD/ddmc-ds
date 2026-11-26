import { describe, expect, it } from 'vitest'
import { advanceSearchHeader, searchHeaderHidden } from '../src/templates/search/search-header-state.js'
const heights={navigation:0,quick:128,search:38,sort:36}
describe('搜索顶部随浏览方向收起/出现',()=>{
  it('逐步浏览下方时先收快筛+活动，再搜索，最后筛选',()=>{
    expect(['quick','search','sort'].map(stage=>searchHeaderHidden(stage as 'quick'|'search'|'sort',heights,64))).toEqual([64,0,0])
    expect(['quick','search','sort'].map(stage=>searchHeaderHidden(stage as 'quick'|'search'|'sort',heights,147))).toEqual([128,19,0])
    expect(['quick','search','sort'].map(stage=>searchHeaderHidden(stage as 'quick'|'search'|'sort',heights,184))).toEqual([128,38,18])
    expect(searchHeaderHidden('navigation',heights,999)).toBe(0)
  })
  it('从页面深处向上浏览，立即恢复整组；再次向下从本次距离开始收起',()=>{
    let distance=advanceSearchHeader(180,700,690,202)
    expect(distance).toBe(0)
    distance=advanceSearchHeader(distance,690,696,202)
    expect(distance).toBe(6)
    expect(searchHeaderHidden('quick',heights,distance)).toBe(6)
    expect(searchHeaderHidden('search',heights,distance)).toBe(0)
  })
  it('收起距离不越过全部头部高度，回到顶部归零，不受弹性负滚动影响',()=>{
    expect(advanceSearchHeader(190,200,500,202)).toBe(202)
    expect(advanceSearchHeader(100,100,0,202)).toBe(0)
    expect(advanceSearchHeader(100,0,-20,202)).toBe(0)
  })
})
