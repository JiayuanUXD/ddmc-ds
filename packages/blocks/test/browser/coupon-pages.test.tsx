import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { DeviceProvider } from '@ddmc-ds/ui'
import { couponCenterHeaderBlock } from '../../src/coupon-center-header/index.js'
import { promoGatherHeaderBlock } from '../../src/promo-gather-header/index.js'
import { productWaterfallBlock } from '../../src/product-waterfall/index.js'
import { demoBlockContext } from '../../src/define.js'

it('历史页使用独立状态页签并上报切换意图', async () => {
  const emit = vi.fn()
  const screen = await render(<DeviceProvider size="content">{couponCenterHeaderBlock.render(couponCenterHeaderBlock.props.parse({ mode: 'history', historyTab: 'used' }), demoBlockContext('history', emit))}</DeviceProvider>)
  expect(screen.getByRole('tab', { name: '已使用' })).toHaveAttribute('aria-selected', 'true')
  await screen.getByRole('tab', { name: '已失效' }).click()
  expect(emit).toHaveBeenLastCalledWith('historyTabChange', { tab: 'expired' })
  expect(screen.container.textContent).not.toContain('未使用(')
  expect(screen.container.textContent).not.toContain('历史优惠券')
})

it('优惠券入口使用85px券卡，时段提示保留原券色并提供详情', async () => {
  const emit = vi.fn()
  const props = promoGatherHeaderBlock.props.parse({ categories: [], coupon: { amount: '2', threshold: '满10元使用', title: '夏日荔枝券', expiry: '有效期至2026-10-31' }, couponProgress: '已享满10减2' })
  const screen = await render(<DeviceProvider size="content">{promoGatherHeaderBlock.render(props, demoBlockContext('gather', emit))}</DeviceProvider>)
  expect(screen.container.querySelector('[data-part="coupon-body"]')?.getBoundingClientRect().height).toBe(85)
  expect(screen.container.querySelector('[data-part="gather-promotion"]')).toBeNull()
  expect(screen.container.textContent).not.toContain('详情')
  await screen.rerender(<DeviceProvider size="content">{promoGatherHeaderBlock.render({ ...props, couponUnavailable: true, couponProgress: '此优惠券当前不在可用时段' }, demoBlockContext('gather', emit))}</DeviceProvider>)
  await screen.getByRole('button', { name: '详情' }).click()
  expect(emit).toHaveBeenLastCalledWith('detailsPress')
  expect(screen.container.querySelector('[data-part="coupon-status-stamp"]')).toBeNull()
})

it('购物车入口展示促销倒计时与赠品，结束后保留活动及赠品信息', async () => {
  const props = promoGatherHeaderBlock.props.parse({ categories: [], promoTag: '满赠(组合)', promoText: '满39元，赠以下商品', promoGap: '39', promotionRemaining: '2天', gift: { image: '/gift.png', title: 'RIO玻璃杯', quantity: 1 } })
  const screen = await render(<DeviceProvider size="content">{promoGatherHeaderBlock.render(props, demoBlockContext('cart-gather'))}</DeviceProvider>)
  expect(screen.container.textContent).toContain('剩2天')
  expect(screen.container.querySelector('[data-part="gather-gift"]')).not.toBeNull()
  expect(screen.container.querySelector('[data-part="coupon-body"]')).toBeNull()
  await screen.rerender(<DeviceProvider size="content">{promoGatherHeaderBlock.render({ ...props, promotionExpired: true }, demoBlockContext('cart-gather'))}</DeviceProvider>)
  expect(screen.container.textContent).toContain('活动已结束')
  expect(screen.container.textContent).toContain('满39元，赠以下商品')
  expect(screen.container.textContent).toContain('RIO玻璃杯')
})


it('凑单加购按实际金额更新差额，并保留商品数量与抢购意图', async () => {
  const emit = vi.fn()
  const props = productWaterfallBlock.props.parse({ spendThreshold: 39, quantities: [], products: [{ id: 'lychee', title: '荔枝', image: '/lychee.jpg', price: '27.9', cartAction: 'grab' }] })
  const screen = await render(<DeviceProvider size="content">{productWaterfallBlock.render(props, demoBlockContext('products', emit))}</DeviceProvider>)
  await screen.getByRole('button', { name: '抢购' }).click()
  expect(emit).toHaveBeenLastCalledWith('add', expect.objectContaining({ id: 'lychee', count: 1, total: '¥27.90', remainingGap: '11.1', quantities: [{ id: 'lychee', quantity: 1 }] }))
  await screen.rerender(<DeviceProvider size="content">{productWaterfallBlock.render({ ...props, quantityThreshold: 2, quantities: [{ id: 'lychee', quantity: 1 }] }, demoBlockContext('waterfall-quantity', emit))}</DeviceProvider>)
  await screen.getByRole('button', { name: '抢购' }).click()
  expect(emit).toHaveBeenLastCalledWith('add', expect.objectContaining({ count: 2, remainingGap: '0' }))
})

it('历史页没有兑换入口，选中分类加粗，倒计时仅数值红色加粗', async () => {
  const history = await render(<DeviceProvider size="content">{couponCenterHeaderBlock.render(couponCenterHeaderBlock.props.parse({ mode: 'history' }), demoBlockContext('history'))}</DeviceProvider>)
  expect(history.container.textContent).not.toContain('优惠券兑换')
  await history.unmount()
  const screen = await render(<DeviceProvider size="content">{promoGatherHeaderBlock.render(promoGatherHeaderBlock.props.parse({ categories: [{ id: 'all', label: '全部' }, { id: 'dairy', label: '乳品烘焙' }], promotionRemaining: '2天' }), demoBlockContext('promotion'))}</DeviceProvider>)
  const active = screen.getByRole('button', { name: '全部', exact: true }).element()
  const other = screen.getByRole('button', { name: '乳品烘焙', exact: true }).element()
  expect(Number(getComputedStyle(active).fontWeight)).toBeGreaterThan(Number(getComputedStyle(other).fontWeight))
  const number = screen.getByText('2', { exact: true }).element()
  const remainder = number.parentElement!
  expect(remainder.textContent).toBe('剩2天')
  expect(getComputedStyle(number).color).not.toBe(getComputedStyle(remainder).color)
  expect(Number(getComputedStyle(number).fontWeight)).toBeGreaterThan(Number(getComputedStyle(remainder).fontWeight))
})
