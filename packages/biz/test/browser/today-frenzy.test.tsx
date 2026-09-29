import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { placeholderImage } from '@ddmc-ds/ui'
import { TodayFrenzy } from '../../src/today-frenzy/TodayFrenzy.js'

const mockProducts = [
  {
    image: placeholderImage('菠菜卷', 200, 200),
    price: '5.8',
    originalPrice: '26.9',
    tagType: 'frenzy' as const,
  },
  {
    image: placeholderImage('沙拉', 200, 200),
    price: '16.55',
    tagType: 'promo-text' as const,
    tagText: '尝鲜价¥16.55',
  },
]

describe('TodayFrenzy 渲染与交互', () => {
  it('正确渲染场次、倒计时、副标题与商品列表', async () => {
    const screen = await render(
      <TodayFrenzy
        session="14点场"
        countdownHours={2}
        countdownMinutes={30}
        countdownSeconds={0}
        subtitle="金秋甜柚 低至¥2.8/个"
        products={mockProducts}
      />,
    )
    expect(screen.container.textContent).toContain('14点场')
    expect(screen.container.textContent).toContain('金秋甜柚 低至¥2.8/个')
    expect(screen.container.textContent).toContain('去翻牌')
    expect(screen.container.textContent).toContain('今日3次翻牌')
    expect(screen.container.textContent).toContain('¥26.9')
  })

  it('点击副标题/更多按钮触发 onMoreClick 回调', async () => {
    const onMoreClick = vi.fn()
    const screen = await render(
      <TodayFrenzy
        subtitle="更多疯抢"
        products={mockProducts}
        onMoreClick={onMoreClick}
      />,
    )
    await screen.getByRole('button', { name: /更多疯抢/ }).click()
    expect(onMoreClick).toHaveBeenCalledTimes(1)
    expect(onMoreClick).toHaveBeenCalledWith({})
  })

  it('点击去翻牌按钮触发 onFlipClick 回调', async () => {
    const onFlipClick = vi.fn()
    const screen = await render(
      <TodayFrenzy
        products={mockProducts}
        onFlipClick={onFlipClick}
      />,
    )
    await screen.getByRole('button', { name: '去翻牌' }).click()
    expect(onFlipClick).toHaveBeenCalledTimes(1)
    expect(onFlipClick).toHaveBeenCalledWith({})
  })

  it('点击商品触发 onProductPress 回调（单对象参数）', async () => {
    const onProductPress = vi.fn()
    const screen = await render(
      <TodayFrenzy
        products={mockProducts}
        onProductPress={onProductPress}
      />,
    )
    const productButtons = screen.container.querySelectorAll('[data-part="疯抢商品"]')
    expect(productButtons.length).toBe(2)
    await (productButtons[0] as HTMLElement).click()
    expect(onProductPress).toHaveBeenCalledTimes(1)
    expect(onProductPress).toHaveBeenCalledWith({
      price: '5.8',
    })
  })

  it('支持键盘 Tab 聚焦并通过 Enter 激活更多入口', async () => {
    const onMoreClick = vi.fn()
    await render(
      <TodayFrenzy
        subtitle="更多疯抢"
        products={mockProducts}
        onMoreClick={onMoreClick}
      />,
    )
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onMoreClick).toHaveBeenCalledTimes(1)
  })

  it('原价删除线（C2）：使用 <s> 标签、textDecorationLine line-through 与 tertiary 颜色', async () => {
    const screen = await render(
      <TodayFrenzy products={mockProducts} />
    )
    const strike = screen.container.querySelector('s')
    expect(strike).not.toBeNull()
    expect(strike?.textContent).toContain('¥26.9')
    const style = window.getComputedStyle(strike!)
    expect(style.textDecorationLine).toBe('line-through')
    expect(style.color).toBe('rgb(128, 128, 128)')
  })
})
