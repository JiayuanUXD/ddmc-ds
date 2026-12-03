import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import {
  SearchField,
  SearchQuickFilter,
  SearchPromotionCard,
  SearchProductCard,
  SearchRankingCard,
  SearchSuggestionItem,
} from '../../src/index.js'
import { searchCarouselExamples, rankingProductExamples } from '../../src/search-demo-data.js'

describe('搜索组件的复用与真实交互', () => {
  it('图片快筛是checkbox，Space键触发checked对象载荷', async () => {
    const onChange = vi.fn()
    const screen = await render(<SearchQuickFilter label="简爱" onChange={onChange} />)
    await screen.getByRole('checkbox', { name: '简爱' }).click()
    expect(onChange).toHaveBeenLastCalledWith({ checked: true })
    await userEvent.keyboard(' ')
    expect(onChange).toHaveBeenLastCalledWith({ checked: false })
  })
  it('搜索栏使用输入后的值，onSearch载荷与原入口保持兼容', async () => {
    const onSearch = vi.fn()
    const screen = await render(<SearchField mode="editing" onSearch={onSearch} />)
    await screen.getByRole('textbox', { name: '搜索关键词' }).fill('有机酸奶')
    await screen.getByRole('button', { name: '搜索', exact: true }).click()
    expect(onSearch).toHaveBeenCalledWith({ keyword: '有机酸奶' })
  })
  it('只读受控搜索没有假清除操作', async () => {
    const screen = await render(<SearchField mode="editing" value="酸奶" />)
    const field = screen.container.querySelector('input')!
    expect(field.readOnly).toBe(true)
    expect(screen.container.querySelector('button')).toBeNull()
  })
  it('类别联想的按钮独立存在，没有嵌套按钮', async () => {
    const onSelect = vi.fn()
    const screen = await render(
      <SearchSuggestionItem kind="category" categoryTitle="乳品烘焙" onSelect={onSelect} />,
    )
    await screen.getByRole('button', { name: '去逛逛' }).click()
    expect(onSelect).toHaveBeenCalledWith({ keyword: '乳品烘焙' })
    expect(screen.container.querySelector('button button')).toBeNull()
  })
  it('促销卡的加购和查看商品分别回调，圆点不生成拥挤的可点按钮', async () => {
    const onCartPress = vi.fn(),
      onProductPress = vi.fn()
    const screen = await render(
      <SearchPromotionCard
        products={searchCarouselExamples}
        onCartPress={onCartPress}
        onProductPress={onProductPress}
      />,
    )
    const cart = screen.container.querySelector('[data-ddmc-component="CartButton"]') as HTMLButtonElement
    cart.click()
    expect(onCartPress).toHaveBeenCalledWith({ key: 'mango' })
    expect(onProductPress).not.toHaveBeenCalled()
    expect(screen.container.querySelector('button button')).toBeNull()
    expect(screen.container.querySelector('[aria-label="活动商品轮播"]')?.getAttribute('tabindex')).toBe('0')
  })
  it('榜单商品点击使用稳定key，不通过标题猜商品身份', async () => {
    const onProductPress = vi.fn()
    const screen = await render(
      <SearchRankingCard products={rankingProductExamples} onProductPress={onProductPress} />,
    )
    await screen.getByRole('button', { name: '第1名，酸奶人气榜第一名' }).click()
    expect(onProductPress).toHaveBeenCalledWith({ key: 'rank-yogurt' })
  })
  it('搜索活动商品行保持84px高度和54px商品图', async () => {
    const screen = await render(<div style={{width:176}}><SearchProductCard image={searchCarouselExamples[0]!.image} title="贵妃芒 约800g" price="38.76" /></div>)
    const product = screen.container.querySelector('[data-ddmc-component="SearchProductCard"]')!
    expect(product.getBoundingClientRect().height).toBe(84)
    expect(product.querySelector('img')!.getBoundingClientRect().width).toBe(54)
    expect(getComputedStyle(product.querySelector('[data-part="amount"] > span:nth-child(2)')!).fontWeight).toBe('700')
  })
})
