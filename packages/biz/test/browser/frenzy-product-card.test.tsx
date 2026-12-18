import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { FrenzyProductCard } from '../../src/frenzy-product-card/FrenzyProductCard.js'
import image from '../../src/frenzy-product-card/assets/berries.jpg'

import { clearToast } from '@ddmc-ds/ui'
import { PurchaseCard } from '../../src/frenzy-product-card/frenzy-product-card.demos.js'
afterEach(() => clearToast())

const product = { image, title: '叮咚定制混合莓', price: '15.8' }

describe('FrenzyProductCard 独立交互目标', () => {
  it('未接业务回调时不制造可聚焦的假按钮', async () => {
    const screen = await render(<FrenzyProductCard {...product} />)
    expect(screen.container.querySelectorAll('button')).toHaveLength(0)
  })
  it('抢购只触发购买回调，不触发商品导航', async () => {
    const onPress = vi.fn()
    const onBuyPress = vi.fn()
    const screen = await render(<FrenzyProductCard {...product} onPress={onPress} onBuyPress={onBuyPress} />)
    await screen.getByRole('button', { name: `抢购${product.title}` }).click()
    expect(onBuyPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
    expect(onPress).not.toHaveBeenCalled()
  })
  it.each(['frenzy', 'standard', 'member'] as const)('泳道卡 %s 的图片与标题共用导航，购买热区不串到导航', async (compactPriceStyle) => {
    const onPress = vi.fn(), onBuyPress = vi.fn()
    const screen = await render(<FrenzyProductCard {...product} compactPriceStyle={compactPriceStyle} onPress={onPress} onBuyPress={onBuyPress} />)
    const navigation = screen.getByRole('button', { name: `查看${product.title}`, exact: true })
    const title = screen.container.querySelector('[data-part="product-title"]')!
    const image = screen.container.querySelector('img')!
    for (const visual of [image, title]) {
      const rect = visual.getBoundingClientRect(), target = navigation.element().getBoundingClientRect()
      await navigation.click({ position: { x: rect.left + rect.width / 2 - target.left, y: rect.top + rect.height / 2 - target.top } })
    }
    expect(onPress).toHaveBeenCalledTimes(2)
    expect(screen.container.querySelectorAll('button[aria-label^="查看"]')).toHaveLength(1)
    const buy = screen.getByRole('button', { name: `${compactPriceStyle === 'frenzy' ? '抢购' : '加购'}${product.title}`, exact: true })
    // 点在图标左侧的透明热区，验证用户实际点击会落在购买入口。
    await buy.click({ position: { x: -8, y: 8 } })
    expect(onBuyPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
    expect(onPress).toHaveBeenCalledTimes(2)
  })
  it.each(['frenzy', 'standard', 'member'] as const)('并排泳道卡 %s 的购买热区不伸进下一张商品卡', async (compactPriceStyle) => {
    const buy = vi.fn(), view = vi.fn()
    const screen = await render(<div style={{ display: 'flex' }}>{['左侧商品', '右侧商品'].map(title => <FrenzyProductCard key={title} {...product} title={title} compactPriceStyle={compactPriceStyle} onPress={view} onBuyPress={buy} />)}</div>)
    const left = screen.getByRole('button', { name: `${compactPriceStyle === 'frenzy' ? '抢购' : '加购'}左侧商品`, exact: true }).element()
    const rect = left.getBoundingClientRect(), pseudo = getComputedStyle(left, '::before')
    const halfHeight = parseFloat(pseudo.height) / 2
    for (const [x, y] of [[rect.right - 1, rect.top + rect.height / 2 - halfHeight + 1], [rect.right - 1, rect.top + rect.height / 2 + halfHeight - 1]]) {
      const target = document.elementFromPoint(x, y)
      expect(left === target || left.contains(target), '购买热区右侧仍命中本卡购买按钮').toBe(true)
    }
    expect(screen.container.querySelectorAll('button button')).toHaveLength(0)
  })
  it('列表卡抢购可以通过键盘激活', async () => {
    const onBuyPress = vi.fn()
    await render(<FrenzyProductCard {...product} layout="list" onBuyPress={onBuyPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onBuyPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
  })
})

describe.each(['card', 'flush'] as const)('疯抢库存与售后入口（%s）', (listStyle) => {
 it.each(['available', 'sold-out'] as const)('完单不改变 %s 库存进度条的颜色、比例和文案', async (campaignStock) => {
  const s = await render(<div>{[false, true].map(orderCompleted => <FrenzyProductCard key={String(orderCompleted)} {...product} layout="list" listStyle={listStyle} priceType="channel" campaignStock={campaignStock} orderCompleted={orderCompleted} progress={{ value: 0.6, text: '仅剩10件' }} />)}</div>)
  const bars = [...s.container.querySelectorAll('[role="progressbar"]')]
  const appearance = bars.map(bar => {
   const fill = bar.querySelector('[data-progress-fill]')!
   return { background: getComputedStyle(bar).backgroundColor, color: getComputedStyle(bar).color, fill: getComputedStyle(fill).backgroundColor, opacity: getComputedStyle(fill).opacity, width: fill.getBoundingClientRect().width, text: bar.textContent, value: bar.getAttribute('aria-valuenow') }
  })
  expect(appearance[0]).toEqual(appearance[1])
  expect(appearance[0]!.opacity).toBe('1')
  expect(appearance[0]!.fill).toBe(campaignStock === 'sold-out' ? 'rgb(255, 193, 194)' : 'rgb(255, 49, 51)')
 })
 it('全部库存售罄时购买不可用，到货提醒与找相似分别触发', async () => {
  const onBuyPress = vi.fn(), onRemindPress = vi.fn(), onSimilarPress = vi.fn(), onPress = vi.fn()
  const s = await render(<FrenzyProductCard {...product} layout="list" listStyle={listStyle} outOfStock onPress={onPress} onBuyPress={onBuyPress} onRemindPress={onRemindPress} onSimilarPress={onSimilarPress} />)
  expect(s.container.querySelector(`button[aria-label="抢购${product.title}"]`)).toBeNull()
  await s.getByRole('button', { name: `到货提醒：${product.title}` }).click()
  await s.getByRole('button', { name: `找相似：${product.title}` }).click()
  expect(onRemindPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
  expect(onSimilarPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
  expect(onBuyPress).not.toHaveBeenCalled()
  expect(onPress).not.toHaveBeenCalled()
 })
 it('活动库存售罄单独保留进度，暂不触发购买', async () => {
  const onBuyPress = vi.fn()
  const s = await render(<FrenzyProductCard {...product} layout="list" listStyle={listStyle} priceType="channel" campaignStock="sold-out" progress={{ value: 0.2, text: '仅剩2件' }} onBuyPress={onBuyPress} />)
  await expect.element(s.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  await expect.element(s.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '已抢光')
  expect(s.container.querySelector('button')).toBeNull()
  expect(onBuyPress).not.toHaveBeenCalled()
 })
 it('有库存的已加购卡仍允许再次购买', async () => {
  const onBuyPress = vi.fn()
  const s = await render(<FrenzyProductCard {...product} layout="list" listStyle={listStyle} priceType="channel" badge={{ count: 1 }} onBuyPress={onBuyPress} />)
  await s.getByRole('button', { name: `抢购${product.title}` }).click()
  expect(onBuyPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
 })
})


describe('疯抢加购反馈与固定布局', () => {
 it.each([
  { orderCompleted: true, reason: 'order-completed' },
  { campaignStock: 'sold-out' as const, reason: 'sold-out' },
  { outOfStock: true, reason: 'sold-out' },
 ])('泳道卡不可购买时只反馈 $reason，不修改示例购物车', async ({ reason, ...state }) => {
  const onBuyPress = vi.fn(), onBuyReject = vi.fn()
  const s = await render(<PurchaseCard {...product} {...state} channelLabel="频道专享价" benefit="低至4折" onBuyPress={onBuyPress} onBuyReject={onBuyReject} />)
  await s.getByRole('button', { name: `抢购${product.title}` }).click()
  expect(onBuyPress).not.toHaveBeenCalled()
  expect(onBuyReject).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price, reason })
  expect(s.container.querySelector('output')).toBeNull()
  await expect.element(page.getByText(reason === 'sold-out' ? '商品已抢光，看看别的吧' : '该商品频道价限购1件，更多购买可至频道外加购', { exact: true })).toBeVisible()
  if ('outOfStock' in state) await expect.element(s.getByText('抢光了', { exact: true })).toBeVisible()
 })
 it('低价标签保留红描边，买赠标签带独立赠字前缀', async () => {
  const s = await render(<FrenzyProductCard {...product} layout="list" tags={['近21天低价', '买1赠1']} />)
  const low = s.getByText('近21天低价').element().parentElement!
  expect(getComputedStyle(low).borderTopStyle).toBe('solid')
  expect(getComputedStyle(low).borderTopColor).not.toBe(getComputedStyle(low).color)
  await expect.element(s.getByText('赠', { exact: true })).toBeVisible()
  await expect.element(s.getByText('买1赠1', { exact: true })).toBeVisible()
 })
 it('数量角标不置灰，业务确认完单后才置灰', async () => {
  const s = await render(<div><FrenzyProductCard {...product} layout="list" priceType="channel" badge={{ count: 1 }} onBuyPress={() => {}} /><FrenzyProductCard {...product} layout="list" priceType="channel" badge={{ count: 1 }} orderCompleted onBuyPress={() => {}} /></div>)
  const buttons = [...s.container.querySelectorAll('button[aria-label^="抢购"]')]
  expect(getComputedStyle(buttons[0]!.parentElement!).opacity).toBe('1')
  expect(Number(getComputedStyle(buttons[1]!.parentElement!).opacity)).toBeLessThan(1)
 })
 it('列表长标题展示两行，灰色标签描边完整留在容器内', async () => {
  const title = '【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g'
  const s = await render(<FrenzyProductCard {...product} layout="list" title={title} tags={['满3件8折', '销量飙升30%']} onPress={() => {}} />)
  const titleNode = [...s.container.querySelectorAll('button')].find(x => x.textContent === title)!
  expect(titleNode.getBoundingClientRect().height).toBe(32)
  const tag = s.getByText('销量飙升30%').element().parentElement!
  expect(getComputedStyle(tag).borderTopStyle).toBe('solid')
  const row = tag.parentElement!.parentElement!
  expect(tag.getBoundingClientRect().top).toBeGreaterThanOrEqual(row.getBoundingClientRect().top)
  expect(tag.getBoundingClientRect().bottom).toBeLessThanOrEqual(row.getBoundingClientRect().bottom)
  await expect.element(s.getByText('折', { exact: true })).toBeVisible()
 })
 it('无标签和长标题仍与有标签商卡保持相同购买位置', async () => {
  const s = await render(<div><FrenzyProductCard {...product} onBuyPress={() => {}} tags={['低至4折']} /><FrenzyProductCard {...product} onBuyPress={() => {}} title="长标题商品名称超过两行时应当截断并保持位置" /></div>)
  const cards = [...s.container.querySelectorAll('article')]
  expect(cards[0]!.getBoundingClientRect().height).toBe(cards[1]!.getBoundingClientRect().height)
  const buyOffsets = cards.map(card => { const buy = card.querySelector('[aria-label^="抢购"]')!; return buy.getBoundingClientRect().top - card.getBoundingClientRect().top })
  expect(buyOffsets[0]).toBe(buyOffsets[1])
 })
 it('普通加购先更新示例购物车，再显示成功提示', async () => {
  const s = await render(<PurchaseCard {...product} />)
  await s.getByRole('button', { name: `抢购${product.title}` }).click()
  await expect.element(s.getByText('示例购物车：1件 · 频道价（本地演示）')).toBeVisible()
  await expect.element(page.getByText('加购成功', { exact: true })).toBeVisible()
 })
 it('限购首次提示限量，超过优惠件数仍入车并标为非专享价', async () => {
  const s = await render(<PurchaseCard {...product} limit={1} />)
  const buy = s.getByRole('button', { name: `抢购${product.title}` })
  await buy.click()
  await expect.element(page.getByText('加购成功，频道价限购1件哟', { exact: true })).toBeVisible()
  await buy.click()
  await expect.element(s.getByText('示例购物车：2件 · 非专享价（本地演示）')).toBeVisible()
  await expect.element(page.getByText('已超优惠件数，将以「非专享价」加购', { exact: true })).toBeVisible()
 })
})


describe('两种 1×1 商卡与低价图标', () => {
 it('卡片商卡四周留白，通栏商卡贴边，图片保持正方形', async () => {
  const s = await render(<div><FrenzyProductCard {...product} layout="list" listStyle="card" /><FrenzyProductCard {...product} layout="list" listStyle="flush" /></div>)
  const cards = [...s.container.querySelectorAll('article')]
  const card = cards[0]!.getBoundingClientRect(), flush = cards[1]!.getBoundingClientRect()
  const cardImage = cards[0]!.querySelector('img')!.getBoundingClientRect()
  const flushImage = cards[1]!.querySelector('img')!.getBoundingClientRect()
  expect(cardImage.left - card.left).toBe(3)
  expect(cardImage.top - card.top).toBe(3)
  expect(card.bottom - cardImage.bottom).toBe(3)
  expect(cardImage.width).toBe(cardImage.height)
  expect(flushImage.left - flush.left).toBe(0)
  expect(flushImage.top - flush.top).toBe(0)
  expect(flushImage.width).toBe(flushImage.height)
 })
 it('列表与小卡的近 X 天低价均带图标且不重复朗读', async () => {
  const s = await render(<div><FrenzyProductCard {...product} tags={['近14天低价']} /><FrenzyProductCard {...product} layout="list" tags={['近21天低价']} /></div>)
  for (const text of ['近14天低价', '近21天低价']) {
   const tag = s.getByText(text).element()
   const icon = tag.querySelector('img')!
   expect(icon).not.toBeNull()
   expect(icon.alt).toBe('')
   expect(icon.complete && icon.naturalWidth > 0).toBe(true)
   expect(icon.getBoundingClientRect().width).toBe(8)
   expect(icon.getBoundingClientRect().height).toBe(12)
  }
 })
})
