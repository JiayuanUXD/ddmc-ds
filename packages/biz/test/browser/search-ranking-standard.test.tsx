import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { DeviceProvider } from '@ddmc-ds/ui'
import { SearchRankingCard } from '../../src/search-ranking-card/SearchRankingCard.js'
import { rankingListExamples } from '../../src/search-demo-data.js'

describe('搜索榜单390标准版',()=>{
 it('390外框、372背景及两大两小图片的几何与核对节点一致',async()=>{
  const screen=await render(<DeviceProvider size="content"><SearchRankingCard layout="list" products={rankingListExamples} onPress={()=>{}} onProductPress={()=>{}}/></DeviceProvider>)
  const root=screen.container.querySelector('[data-ddmc-component="SearchRankingCard"]')!
  const base=root.getBoundingClientRect()
  expect(base.width).toBe(390);expect(base.height).toBe(119)
  const body=root.querySelector('[data-part="ranking-list-body"]')!.getBoundingClientRect()
  expect(body.x-base.x).toBe(9);expect(body.width).toBe(372)
  const frames=[...root.querySelectorAll('[aria-label^="第"]')].map(node=>{const b=node.getBoundingClientRect();return[b.x-base.x,b.y-base.y,b.width,b.height]})
  expect(frames).toEqual([[111,8.5,102,102],[219,8.5,102,102],[327,8.5,48,48],[327,62.5,48,48]])
  const button=root.querySelector('[data-ddmc-component="Button"]')!.getBoundingClientRect()
  expect([button.x-base.x,button.y-base.y,button.width,button.height]).toEqual([29,66,62,21])
  const title=[...root.querySelectorAll('span')].find(el=>el.textContent==='酸奶回购榜')!
  expect(getComputedStyle(title).fontWeight).toBe('500')
 })
 it('查看榜单和各名次商品分别使用正确回调',async()=>{
  const onPress=vi.fn(),onProductPress=vi.fn()
  const screen=await render(<DeviceProvider size="content"><SearchRankingCard layout="list" products={rankingListExamples} onPress={onPress} onProductPress={onProductPress}/></DeviceProvider>)
  await screen.getByRole('button',{name:'查看榜单',exact:true}).click()
  expect(onPress).toHaveBeenCalledOnce();expect(onProductPress).not.toHaveBeenCalled()
  await screen.getByRole('button',{name:'第2名，如实酸奶',exact:true}).click()
  expect(onProductPress).toHaveBeenLastCalledWith({key:'rank-cup'})
 })
 it.each(['light','dark'] as const)('%s：按钮文字居中，card/list全部商品图衬底固定白色',async theme=>{
  const screen=await render(<DeviceProvider size="content" theme={theme}>
   <SearchRankingCard layout="card" products={rankingListExamples} onProductPress={()=>{}}/>
   <SearchRankingCard layout="list" products={rankingListExamples} onPress={()=>{}} onProductPress={()=>{}}/>
  </DeviceProvider>)
  await document.fonts.ready
  const frames=[...screen.container.querySelectorAll<HTMLElement>('[data-ddmc-theme-support="light-only"]')]
  expect(frames).toHaveLength(8)
  for(const frame of frames){
   expect(frame.dataset.theme).toBe('light')
   expect(getComputedStyle(frame).backgroundColor).toBe('rgb(255, 255, 255)')
  }
  const list=screen.container.querySelector('[data-part="ranking-list-body"]')!
  const button=list.querySelector('[data-ddmc-component="Button"]')!
  const box=button.getBoundingClientRect(),label=button.querySelector('span')!.getBoundingClientRect()
  expect(Math.abs(label.x+label.width/2-(box.x+box.width/2))).toBeLessThan(0.1)
  expect(Math.abs(label.y+label.height/2-(box.y+box.height/2))).toBeLessThan(0.1)
  expect([box.width,box.height]).toEqual([62,21])
 })
})
