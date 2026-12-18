import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page } from 'vitest/browser'
import { DeviceProvider } from '@ddmc-ds/ui'
import { templates } from '../../src/index.js'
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

it('默认会场连续组合两个楼层，省心价入口与商品导航热区不重叠', async () => {
 const emit = vi.fn(), block = blocks.FrenzyHeroHeader
 const screen = await render(block.render(block.props.parse({
  flashItems: [{ id: 'fl-1', ...product, hint: '低至6.5折', originPrice: '18.8' }],
  mindProducts: [{ ...product, title: '省心价商品', compactPriceStyle: 'member' }],
 }), demoBlockContext('default-venue', emit)))
 const hero = screen.container.querySelector('[aria-label="今日疯抢"]')!
 const flash = hero.querySelector('section[aria-label="限时抢特价"]')!
 const mind = hero.querySelector('section[aria-label="省心价"]')!
 expect(flash.getBoundingClientRect().top - hero.getBoundingClientRect().top).toBe(128)
 expect(mind.getBoundingClientRect().height).toBe(168)
 const more = screen.container.querySelector('section[aria-label="省心价"] button')!
 const navigation = screen.container.querySelector('button[aria-label="查看省心价商品"]')!
 const moreHotBottom = more.getBoundingClientRect().top + more.getBoundingClientRect().height / 2 + 22
 expect(navigation.getBoundingClientRect().top).toBeGreaterThanOrEqual(moreHotBottom)
 await screen.getByRole('button', { name: '查看全部', exact: true }).click()
 expect(emit).toHaveBeenCalledExactlyOnceWith('mindMorePress')
 emit.mockClear()
 await screen.getByRole('button', { name: '加购省心价商品', exact: true }).click()
 expect(emit).toHaveBeenCalledExactlyOnceWith('mindBuyPress', { index: 0 })
 emit.mockClear()
 await screen.getByRole('button', { name: '查看省心价商品', exact: true }).click()
 expect(emit).toHaveBeenCalledExactlyOnceWith('mindProductPress', { index: 0 })
})

for (const screenWidth of [375, 390]) {
 it(`${screenWidth}px会场保持两侧9px，楼层与feeds填满可用宽度`, async () => {
  const flash = blocks.FrenzyFlashSale, mind = blocks.FrenzyMindPrice, feed = blocks.FrenzyDealList
  const screen = await render(<div data-testid="responsive-venue" style={{ width: `${screenWidth}px` }}>
   {flash.render(flash.props.parse({ products: [product, product, product, product] }), demoBlockContext('flash-width'))}
   {mind.render(mind.props.parse({ products: [{ ...product, compactPriceStyle: 'member' }] }), demoBlockContext('mind-width'))}
   {feed.render(feed.props.parse({ tabs: [], deals: [{ ...product, id: 'feed-1', tab: 'rec', sellingPoint: '', originPrice: '13.8' }] }), demoBlockContext('feed-width'))}
  </div>)
  const container = screen.container.querySelector('[data-testid="responsive-venue"]')!.getBoundingClientRect()
  for (const element of screen.container.querySelectorAll('section, article[data-layout="list"]')) {
   const rect = element.getBoundingClientRect()
   expect(rect.left - container.left).toBe(9)
   expect(container.right - rect.right).toBe(9)
   expect(rect.width).toBe(screenWidth - 18)
  }
  const list = screen.container.querySelector('article[data-layout="list"]')!
  expect(list.querySelector('img')!.getBoundingClientRect().width).toBe(120)
  expect(screen.container.querySelector('article[data-layout="compact"]')!.getBoundingClientRect().width).toBe(107)
  const flashSection = screen.container.querySelector('section[aria-label="限时抢特价"]')!
  const banner = flashSection.querySelector('img[alt="本场活动"]')!.getBoundingClientRect()
  expect(banner.right).toBe(flashSection.getBoundingClientRect().right)
  expect(banner.width).toBe(253)
  expect(container.width).toBe(screenWidth)
 })
}

it('标题和翻牌固定在滚动容器外，横条透明悬浮在内容上', async () => {
 const hero = blocks.FrenzyHeroHeader, template = templates.secondary
 const screen = await render(<DeviceProvider>{template.render(template.props.parse({ header: 'none', homeIndicatorOverlay: true }), {
  header: hero.render(hero.props.parse({ region: 'navigation', flashItems: [] }), demoBlockContext('fixed-head')),
  content: <div style={{ height: '1500px' }}>滚动商品区</div>,
 }, {})}</DeviceProvider>)
 const header = screen.container.querySelector('[aria-label="疯抢固定头部"]')!
 const before = header.getBoundingClientRect()
 const scroll = screen.container.querySelector<HTMLElement>('.overflow-y-auto')!
 const indicator = screen.container.querySelector('[data-ddmc-component="HomeIndicator"]')!
 expect(scroll.getBoundingClientRect().top).toBe(before.bottom)
 const entry = screen.container.querySelector('[data-ddmc-component="FrenzyFlipEntry"]')!.getBoundingClientRect()
 expect(entry.left - before.left).toBe(9)
 expect(before.right - entry.right).toBe(9)
 scroll.scrollTop = 400
 await vi.waitFor(() => expect(scroll.scrollTop).toBe(400))
 expect(header.getBoundingClientRect().top).toBe(before.top)
 expect(header.getBoundingClientRect().bottom).toBe(before.bottom)
 expect(getComputedStyle(indicator).backgroundColor).toBe('rgba(0, 0, 0, 0)')
 expect(scroll.getBoundingClientRect().bottom).toBeGreaterThan(indicator.getBoundingClientRect().top)
})

for (const kind of ['flash', 'mind'] as const) {
 it(`${kind}查看更多打开原稿商品弹窗，购买与查看独立，关闭恢复背景`, async () => {
  const emit = vi.fn(), block = blocks.FrenzyHeroHeader
  const panelProducts = [{ ...product, id: 'panel-1', tab: 'fruit', sellingPoint: '放软更甜', originPrice: '13.8', discountLabel: '低至6.3折' }]
  const screen = await render(<DeviceProvider>{block.render(block.props.parse({
   flashItems: [{ ...product, id: 'fl-1', hint: '低至6.5折', originPrice: '18.8' }],
   mindProducts: [{ ...product, compactPriceStyle: 'member' }],
   flashMoreProducts: panelProducts, mindMoreProducts: panelProducts,
  }), demoBlockContext('panel', emit))}</DeviceProvider>)
  await screen.getByRole('button', { name: kind === 'flash' ? '查看更多限时抢' : '查看全部', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: kind === 'flash' ? '限时抢特价' : '省心价', exact: true })
  await expect.element(dialog).toBeVisible()
  if (kind === 'mind') {
   await expect.element(dialog.getByText('省心价，是叮咚精选部分民生商品，推出的稳定低价承诺。让您', { exact: false })).toBeVisible()
   await dialog.getByRole('button', { name: '水果鲜花', exact: true }).click()
  } else await expect.element(dialog.getByRole('timer')).toBeVisible()
  emit.mockClear()
  await dialog.getByRole('button', { name: '抢购测试商品', exact: true }).click()
  expect(emit).toHaveBeenCalledExactlyOnceWith('panelBuyPress', { id: 'panel-1' })
  emit.mockClear()
  await dialog.getByRole('button', { name: '查看测试商品', exact: true }).first().click()
  expect(emit).toHaveBeenCalledExactlyOnceWith('panelProductPress', { id: 'panel-1' })
  await dialog.getByRole('button', { name: '关闭', exact: true }).click()
  await expect.element(dialog).not.toBeInTheDocument()
 })
}

for (const width of [375, 390]) {
 it(`${width}px可点击广告贴右，剩余宽度由楼层背景承接`, async () => {
  const block = blocks.FrenzyHeroHeader
  const screen = await render(<div style={{ width: `${width}px` }}>{block.render(block.props.parse({
   region: 'floors', flashItems: [{ ...product, id: 'fl-1', hint: '', originPrice: '18.8' }],
   flashMoreProducts: [{ ...product, id: 'panel-1', tab: 'rec', sellingPoint: '', originPrice: '18.8' }],
  }), demoBlockContext('advert-align'))}</div>)
  const floor = screen.container.querySelector('section')!.getBoundingClientRect()
  const header = screen.getByRole('button', { name: '查看更多限时抢', exact: true }).element().getBoundingClientRect()
  const banner = screen.container.querySelector('img[alt="本场活动"]')!.getBoundingClientRect()
  expect(header.width).toBe(floor.width)
  expect(banner.right).toBe(floor.right)
  expect(banner.width).toBe(253)
  expect(banner.height).toBe(40)
  expect(getComputedStyle(screen.container.querySelector('section')!).backgroundImage).not.toBe('none')
 })
}
