import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page } from 'vitest/browser'
import { useState } from 'react'
import { blocks, demoBlockContext, type BlockContext } from '../../src/index.js'
const product = { image: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', title: '测试商品', price: '11.8' }
describe('疯抢楼层事件', () => {
 for (const name of ['FrenzyFlashSale', 'FrenzyMindPrice'] as const) {
  it(`${name} 的商品与购买事件分别携带商品序号`, async () => {
   const block = blocks[name], emit = vi.fn()
   const s = await render(block.render(block.props.parse({ products: [product] }), demoBlockContext('test', emit)))
   await s.getByRole('button', { name: '查看测试商品' }).first().click()
   expect(emit).toHaveBeenCalledWith('productPress', { index: 0 })
   emit.mockClear()
   await s.getByRole('button', { name: name === 'FrenzyMindPrice' ? '加购测试商品' : '抢购测试商品' }).click()
   expect(emit).toHaveBeenCalledExactlyOnceWith('buyPress', { index: 0 })
  })
  it(`${name} 无事件绑定时保留只读商品`, async () => {
   const block = blocks[name]
   const ctx: BlockContext = { ...demoBlockContext('readonly'), handler: () => undefined }
   const s = await render(block.render(block.props.parse({ products: [product] }), ctx))
   expect(s.container.querySelectorAll('button')).toHaveLength(0)
  })
 }
})

describe('会场楼层复用已确认组件后的事件衔接', () => {
 for (const subscribed of [false, true]) {
  it(`更多菜单保留${subscribed ? '取消' : ''}订阅事件，入口点击仍分别转发`, async () => {
   const block = blocks.FrenzyHeroHeader, emit = vi.fn()
   const screen = await render(block.render(block.props.parse({ subscribed, flashItems: [] }), demoBlockContext('hero', emit)))
   for (const [label, event] of [['返回', 'back'], ['购物车', 'cartPress'], ['分享', 'sharePress'], ['查看活动', 'noticeAction']]) {
    emit.mockClear()
    await screen.getByRole('button', { name: label, exact: true }).click()
    expect(emit).toHaveBeenCalledExactlyOnceWith(event)
   }
   emit.mockClear()
   await screen.getByRole('button', { name: '更多', exact: true }).click()
   expect(emit).not.toHaveBeenCalled()
   await page.getByRole('menuitem', { name: subscribed ? '取消开抢提醒' : '订阅开抢提醒' }).click()
   expect(emit).toHaveBeenCalledExactlyOnceWith('subscribeToggle')
   await expect.element(page.getByRole('menu', { name: '疯抢更多操作' })).not.toBeInTheDocument()
  })
 }
 it('从展开分类选择后通知页面并筛选商品，查看与抢购仍携带商品ID', async () => {
  const block = blocks.FrenzyDealList, emit = vi.fn()
  const tabs = [{ key: 'rec', label: '推荐' }, { key: 'fruit', label: '水果' }]
  const deals = ['fruit', 'veg'].map(tab => ({ id: tab, tab, image: product.image, title: tab === 'fruit' ? '水果商品' : '蔬菜商品', sellingPoint: '', price: '11.8', originPrice: '13.8' }))
  function ControlledList() {
   const [activeTab, setActiveTab] = useState('rec')
   const ctx = demoBlockContext('list', (name, ...args) => { emit(name, ...args); if (name === 'tabChange') setActiveTab((args[0] as { key: string }).key) })
   return block.render(block.props.parse({ tabs, deals, activeTab }), ctx)
  }
  const screen = await render(<ControlledList />)
  await screen.getByRole('button', { name: '展开全部分类' }).click()
  await page.getByRole('dialog', { name: '全部分类' }).getByRole('button', { name: '水果', exact: true }).click()
  expect(emit).toHaveBeenCalledWith('tabChange', { key: 'fruit' })
  await expect.element(page.getByRole('dialog', { name: '全部分类' })).not.toBeInTheDocument()
  expect(screen.container.textContent).toContain('水果商品')
  expect(screen.container.textContent).not.toContain('蔬菜商品')
  emit.mockClear()
  await screen.getByRole('button', { name: '查看水果商品', exact: true }).first().click()
  expect(emit).toHaveBeenCalledExactlyOnceWith('cardPress', { id: 'fruit' })
  emit.mockClear()
  await screen.getByRole('button', { name: '抢购水果商品', exact: true }).click()
  expect(emit).toHaveBeenCalledExactlyOnceWith('grabPress', { id: 'fruit' })
 })
 it('页头与分类没有事件绑定时不产生可操作入口', async () => {
  const ctx: BlockContext = { ...demoBlockContext('readonly'), handler: () => undefined }
  const screen = await render(<>
   {blocks.FrenzyHeroHeader.render(blocks.FrenzyHeroHeader.props.parse({ flashItems: [] }), ctx)}
   {blocks.FrenzyDealList.render(blocks.FrenzyDealList.props.parse({ tabs: [{ key: 'rec', label: '推荐' }], deals: [] }), ctx)}
  </>)
  expect(screen.container.querySelectorAll('button')).toHaveLength(0)
 })
})

it('会场商品区全部复用已确认商卡，查看与加购事件独立', async () => {
 const emit = vi.fn(), block = blocks.FrenzyHeroHeader
 const screen = await render(block.render(block.props.parse({ flashItems: [{ id: 'fl-1', ...product, hint: '低至6.5折', originPrice: '18.8' }] }), demoBlockContext('hero-products', emit)))
 expect(screen.container.querySelectorAll('[data-ddmc-component="FrenzyProductCard"]')).toHaveLength(1)
 expect(screen.container.querySelectorAll('[aria-label="横滑商品列表"]')).toHaveLength(1)
 await screen.getByRole('button', { name: '查看测试商品', exact: true }).click()
 expect(emit).toHaveBeenCalledExactlyOnceWith('flashItemPress', { id: 'fl-1' })
 emit.mockClear()
 await screen.getByRole('button', { name: '抢购测试商品', exact: true }).click()
 expect(emit).toHaveBeenCalledExactlyOnceWith('flashItemBuy', { id: 'fl-1' })
})
