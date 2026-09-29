import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { placeholderImage } from '@ddmc-ds/ui'
import { ProductCard } from '../../src/product-card/ProductCard.js'

describe('ProductCard 渲染与布局变体', () => {
  const mockProduct = {
    image: placeholderImage('特选有机草莓', '#10B981', 400, 400),
    title: '特选有机草莓 500g',
    price: '29.90',
    unit: '/盒',
  }

  it('单列布局（single-col）正常渲染图片、标题与价格', async () => {
    const screen = await render(
      <ProductCard
        layout="single-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        unit={mockProduct.unit}
        orderCount="2.1万人已下单"
      />,
    )
    expect(screen.container.textContent).toContain('特选有机草莓 500g')
    expect(screen.container.textContent).toContain('29')
    expect(screen.container.textContent).toContain('.90')
    expect(screen.container.textContent).toContain('2.1万人已下单')
  })

  it('双列布局（double-col）正常渲染星级与利益点', async () => {
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        unit={mockProduct.unit}
        star
        benefitPoint="鲜甜多汁｜原产地直供"
      />,
    )
    expect(screen.container.textContent).toContain('五星')
    expect(screen.container.textContent).toContain('鲜甜多汁｜原产地直供')
  })

  it('营销标签渲染（绿色底与省/折标签）', async () => {
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        mktTags={[
          { type: '绿色底', text: '明日送达' },
          { type: '省', text: '省3元' },
        ]}
      />,
    )
    expect(screen.container.textContent).toContain('明日送达')
    expect(screen.container.textContent).toContain('省3元')
  })

  it('缺货态（outOfStock）覆盖遮罩且加购按钮禁用', async () => {
    const onCartPress = vi.fn()
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        outOfStock
        outOfStockText="补货中"
        onCartPress={onCartPress}
      />,
    )
    expect(screen.container.textContent).toContain('补货中')
    // 遮罩存在
    const mask = screen.container.querySelector('[data-part="缺货遮罩"]')
    expect(mask).not.toBeNull()

    // 禁用态加购按钮为到货提醒且处于 disabled
    const cartBtn = screen.getByRole('button', { name: '到货提醒', exact: true })
    expect(cartBtn).toBeDisabled()
    expect(onCartPress).not.toHaveBeenCalled()
  })

  it('点击卡片触发 onPress 回调（规范单对象入参）', async () => {
    const onPress = vi.fn()
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        onPress={onPress}
      />,
    )
    // 点击卡片根部或图片区域
    const img = screen.container.querySelector('img')!
    await img.click()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onPress).toHaveBeenCalledWith({
      title: mockProduct.title,
      price: mockProduct.price,
    })
  })

  it('点击购物车按钮触发 onCartPress 回调且阻止冒泡到卡片 onPress', async () => {
    const onPress = vi.fn()
    const onCartPress = vi.fn()
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        onPress={onPress}
        onCartPress={onCartPress}
      />,
    )
    const cartBtn = screen.getByRole('button', { name: '加入购物车', exact: true })
    await cartBtn.click()
    expect(onCartPress).toHaveBeenCalledTimes(1)
    expect(onCartPress).toHaveBeenCalledWith({
      title: mockProduct.title,
      price: mockProduct.price,
    })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('支持键盘 Tab 聚焦到购物车按钮并按 Enter 触发加购', async () => {
    const onCartPress = vi.fn()
    await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        onCartPress={onCartPress}
      />,
    )
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onCartPress).toHaveBeenCalledTimes(1)
  })
})
