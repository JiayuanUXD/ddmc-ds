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
