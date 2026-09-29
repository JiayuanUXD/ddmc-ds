import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { placeholderImage } from '@ddmc-ds/ui'
import { ProductCard } from '../../src/product-card/ProductCard.js'

describe('ProductCard 渲染与布局变体', () => {
  const mockProduct = {
    image: placeholderImage('特选有机草莓', 400, 400),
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

  it('原价删除线（C2）：使用 <s> 标签、textDecorationLine line-through 与 tertiary 颜色', async () => {
    const screen = await render(
      <ProductCard
        layout="swimlane"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        originPrice="39.90"
      />,
    )
    const strike = screen.container.querySelector('s')
    expect(strike).not.toBeNull()
    expect(strike?.textContent).toContain('¥39.90')
    const style = window.getComputedStyle(strike!)
    expect(style.textDecorationLine).toBe('line-through')
    expect(style.color).toBe('rgb(128, 128, 128)')
  })

  it('次要文字颜色（C2）：单位与副文案使用 text-tertiary (#808080)', async () => {
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        unit="/盒"
        benefitPoint="鲜甜多汁｜原产地直供"
      />,
    )
    const unitEl = screen.container.querySelector('.type-standard-11') as HTMLElement
    expect(unitEl).not.toBeNull()
    const unitStyle = window.getComputedStyle(unitEl)
    expect(unitStyle.color).toBe('rgb(128, 128, 128)')
  })

  it('营销标签颜色精准还原（C2）：橙色底与蓝色底', async () => {
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        mktTags={[
          { type: '橙色底', text: '限时特价' },
          { type: '蓝色底', text: '首单特惠' },
        ]}
      />,
    )
    const orangeTag = screen.container.querySelector('span[style*="rgb(255, 122, 0)"], span[style*="#FF7A00"]') ||
      Array.from(screen.container.querySelectorAll('span')).find(s => s.textContent === '限时特价')
    expect(orangeTag).not.toBeNull()
    expect(window.getComputedStyle(orangeTag!).color).toBe('rgb(255, 122, 0)')

    const blueTag = screen.container.querySelector('span[style*="rgb(51, 175, 255)"], span[style*="#33AFFF"]') ||
      Array.from(screen.container.querySelectorAll('span')).find(s => s.textContent === '首单特惠')
    expect(blueTag).not.toBeNull()
    expect(window.getComputedStyle(blueTag!).color).toBe('rgb(51, 175, 255)')
  })

  it('绿卡返现右侧块（C2）：描边 #E3CA9E，文字 #955931', async () => {
    const screen = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        mktTags={[
          { type: '绿卡返现', text: '返¥0.88' },
        ]}
      />,
    )
    const cashbackText = Array.from(screen.container.querySelectorAll('span')).find(s => s.textContent === '返¥0.88')
    expect(cashbackText).not.toBeNull()
    expect(window.getComputedStyle(cashbackText!).color).toBe('rgb(149, 89, 49)')
    const cashbackBox = cashbackText!.parentElement as HTMLElement
    expect(window.getComputedStyle(cashbackBox).borderColor).toBe('rgb(227, 202, 158)')
  })

  it('缺货遮罩（C2）：4种状态与双列12px/单列10px字号', async () => {
    // 缺货公告 (double-col: 12px)
    const s1 = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        outOfStock
        outOfStockText="缺货公告"
      />,
    )
    const pill1 = s1.container.querySelector('[data-part="缺货遮罩"] > div') as HTMLElement
    expect(pill1).not.toBeNull()
    const text1 = pill1.querySelector('[data-part="缺货文字"]') as HTMLElement
    expect(window.getComputedStyle(text1).fontSize).toBe('12px')
    expect(pill1.querySelector('svg')).not.toBeNull()

    // 补货中 (double-col: dark gray bg + white text)
    const s2 = await render(
      <ProductCard
        layout="double-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        outOfStock
        outOfStockText="补货中"
      />,
    )
    const pill2 = s2.container.querySelector('[data-part="缺货遮罩"] > div') as HTMLElement
    const text2 = pill2.querySelector('[data-part="缺货文字"]') as HTMLElement
    expect(window.getComputedStyle(text2).color).toBe('rgb(255, 255, 255)')
    expect(window.getComputedStyle(text2).fontSize).toBe('12px')

    // 预计到货时间 (single-col: overlay bg + 10px white text)
    const s3 = await render(
      <ProductCard
        layout="single-col"
        image={mockProduct.image}
        title={mockProduct.title}
        price={mockProduct.price}
        outOfStock
        outOfStockText="预计明天22:00到货"
      />,
    )
    const pill3 = s3.container.querySelector('[data-part="缺货遮罩"] > div') as HTMLElement
    const text3 = pill3.querySelector('[data-part="缺货文字"]') as HTMLElement
    expect(window.getComputedStyle(text3).fontSize).toBe('10px')
    expect(window.getComputedStyle(text3).color).toBe('rgb(255, 255, 255)')
  })
})
