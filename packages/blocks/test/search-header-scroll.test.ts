import { describe, expect, it } from 'vitest'
import { advanceSearchHeader, searchHeaderHidden, headerSnapTarget, headerStops } from '../src/templates/search/search-header-state.js'
const heights={navigation:0,quick:128,search:38,sort:36}
describe('搜索顶部随浏览方向收起/出现',()=>{
  it('逐步浏览下方时先收快筛+活动，再搜索，最后筛选',()=>{
    expect(['quick','search','sort'].map(stage=>searchHeaderHidden(stage as 'quick'|'search'|'sort',heights,64))).toEqual([64,0,0])
    expect(['quick','search','sort'].map(stage=>searchHeaderHidden(stage as 'quick'|'search'|'sort',heights,147))).toEqual([128,19,0])
    expect(['quick','search','sort'].map(stage=>searchHeaderHidden(stage as 'quick'|'search'|'sort',heights,184))).toEqual([128,38,18])
    expect(searchHeaderHidden('navigation',heights,999)).toBe(0)
  })
  it('从页面深处向上浏览，立即恢复整组；再次向下从本次距离开始收起',()=>{
    let distance=advanceSearchHeader(180,700,690,heights)
    expect(distance).toBe(0)
    distance=advanceSearchHeader(distance,690,696,heights)
    expect(distance).toBe(6)
    expect(searchHeaderHidden('quick',heights,distance)).toBe(6)
    expect(searchHeaderHidden('search',heights,distance)).toBe(0)
  })
  it('收起距离不越过全部头部高度，回到顶部归零，不受弹性负滚动影响',()=>{
    expect(advanceSearchHeader(190,200,500,heights)).toBe(202)
    expect(advanceSearchHeader(100,100,0,heights)).toBe(0)
    expect(advanceSearchHeader(100,0,-20,heights)).toBe(0)
  })
})

describe('穹顶50%松手吸附',()=>{
  it.each([[1,0],[59,0],[60,120],[119,120],[0,null],[120,null],[500,null]])('滚动%s时目标为%s',(top,target)=>{
    expect(headerSnapTarget(top!,{...heights,dome:120,quick:0},false)).toBe(target)
  })
})

describe('穹顶、快筛、顶栏依次吸附', () => {
  const mixed = { ...heights, dome: 120, compact: 38 }
  it('保留标签行，向上只带回搜索和排序，回到首行才露出图片', () => {
    expect(headerStops(mixed)).toEqual({ dome: 120, quick: 210, end: 284 })
    expect(searchHeaderHidden('quick', mixed, 120)).toBe(0)
    expect(searchHeaderHidden('quick', mixed, 600)).toBe(90)
    expect(advanceSearchHeader(284, 700, 550, mixed)).toBe(210)
    expect(advanceSearchHeader(210, 550, 190, mixed)).toBe(190)
    expect(advanceSearchHeader(190, 190, 80, mixed)).toBe(80)
  })
  it.each([[164,120],[165,210],[210,null],[246,210],[247,284],[284,null]])('上推到 %s 松手', (distance,target) => {
    expect(headerSnapTarget(distance!,mixed,false)).toBe(target)
  })
  it('反向拖动恰好过半时展开本段', () => {
    expect(headerSnapTarget(247,mixed,true)).toBe(210)
    expect(headerSnapTarget(165,mixed,true)).toBe(120)
    expect(headerSnapTarget(60,mixed,true)).toBe(0)
  })
})
