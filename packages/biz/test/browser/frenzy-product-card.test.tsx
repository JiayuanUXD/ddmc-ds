import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { FrenzyProductCard } from '../../src/frenzy-product-card/FrenzyProductCard.js'
import image from '../../src/frenzy-product-card/assets/berries.jpg'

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
  it('列表卡抢购可以通过键盘激活', async () => {
    const onBuyPress = vi.fn()
    await render(<FrenzyProductCard {...product} layout="list" onBuyPress={onBuyPress} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onBuyPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
  })
})

describe('疯抢库存与售后入口', () => {
 it('全部库存售罄时购买不可用，到货提醒与找相似分别触发', async () => {
  const onBuyPress = vi.fn(), onRemindPress = vi.fn(), onSimilarPress = vi.fn(), onPress = vi.fn()
  const s = await render(<FrenzyProductCard {...product} layout="list" outOfStock onPress={onPress} onBuyPress={onBuyPress} onRemindPress={onRemindPress} onSimilarPress={onSimilarPress} />)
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
  const s = await render(<FrenzyProductCard {...product} layout="list" priceType="channel" campaignStock="sold-out" progress={{ value: 0.2, text: '仅剩2件' }} onBuyPress={onBuyPress} />)
  await expect.element(s.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  await expect.element(s.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '已抢光')
  expect(s.container.querySelector('button')).toBeNull()
  expect(onBuyPress).not.toHaveBeenCalled()
 })
 it('有库存的已加购卡仍允许再次购买', async () => {
  const onBuyPress = vi.fn()
  const s = await render(<FrenzyProductCard {...product} layout="list" priceType="channel" badge={{ count: 1 }} onBuyPress={onBuyPress} />)
  await s.getByRole('button', { name: `抢购${product.title}` }).click()
  expect(onBuyPress).toHaveBeenCalledExactlyOnceWith({ title: product.title, price: product.price })
 })
})
