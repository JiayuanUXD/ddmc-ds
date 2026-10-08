// 接手 T7（评审 C4：分类一级分类点了不变；评审 I4：右侧列表滚不动）：在真实分类页里——
// 1. 右侧商品列表在一级页骨架（scrollContent: false）里能独立滚动，滚到底后最后一个商品卡片的下沿不低于 TabBar 顶边；
// 2. 一级分类由页面变量 categoryId 驱动：点「肉禽蛋」→ 它 aria-selected="true"、「水产海鲜」变 false，右侧显示已有空态
//    「该分类下暂无商品」（mock 只有水产海鲜一类的数据，如实显示空态，见 category-view/rules.md）；点回「水产海鲜」恢复列表；
// 3. 点「加入购物车」→ TabBar 购物车角标加一（页面配置 cartAdd → increment cartCount）。
// 楼层 + 骨架层面的同一滚动断言（8 个商品，不依赖 page 包）在 packages/blocks/test/browser/category-scroll.test.tsx。
import { describe, expect, it } from 'vitest'
import type { RenderResult } from 'vitest-browser-react'
import { renderRealPage } from './real-page.js'

function scrollParentOf(el: Element): HTMLElement {
  let current = el.parentElement
  while (current) {
    if (/(auto|scroll)/.test(getComputedStyle(current).overflowY)) return current
    current = current.parentElement
  }
  throw new Error('没有找到纵向滚动祖先')
}

function productCards(screen: RenderResult): Element[] {
  return [...screen.container.querySelectorAll('[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"]')]
}

function cartBadge(screen: RenderResult): string {
  const tab = screen.getByRole('tab', { name: /购物车/ }).element()
  return tab.querySelector('[data-ddmc-component="Badge"]')?.textContent ?? ''
}

describe('真实分类页（content/pages/category）', () => {
  it('右侧列表滚到底后，最后一个商品卡片的下沿不低于 TabBar 顶边', async () => {
    const screen = await renderRealPage('category')
    const cards = productCards(screen)
    expect(cards.length, '前提：右侧有商品').toBeGreaterThan(0)
    const last = cards[cards.length - 1]!
    const list = scrollParentOf(last)
    list.scrollTop = list.scrollHeight
    const tabBar = screen.container.querySelector('[data-ddmc-component="TabBar"]')
    expect(tabBar, '前提：TabBar 渲染了').not.toBeNull()
    expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(tabBar!.getBoundingClientRect().top)
  })

  it('点「肉禽蛋」→ 选中切过去、右侧显示「该分类下暂无商品」；点回「水产海鲜」恢复列表', async () => {
    const screen = await renderRealPage('category')
    const meat = screen.getByRole('tab', { name: '肉禽蛋' })
    const seafood = screen.getByRole('tab', { name: '水产海鲜' })
    expect(seafood.element().getAttribute('aria-selected'), '前提：初始选中「水产海鲜」').toBe('true')
    expect(meat.element().getAttribute('aria-selected')).toBe('false')
    const before = productCards(screen).length
    expect(before).toBeGreaterThan(0)

    await meat.click()
    await expect.element(meat).toHaveAttribute('aria-selected', 'true')
    await expect.element(seafood).toHaveAttribute('aria-selected', 'false')
    expect(screen.container.querySelector('[data-ddmc-block="CategoryView"]')?.textContent).toContain('该分类下暂无商品')
    expect(productCards(screen).length).toBe(0)

    await seafood.click()
    await expect.element(seafood).toHaveAttribute('aria-selected', 'true')
    await expect.element(meat).toHaveAttribute('aria-selected', 'false')
    expect(productCards(screen).length).toBe(before)
    expect(screen.container.querySelector('[data-ddmc-block="CategoryView"]')?.textContent).not.toContain('该分类下暂无商品')
  })

  it('点第一个商品的「加入购物车」→ TabBar 购物车角标加一', async () => {
    const screen = await renderRealPage('category')
    const before = Number(cartBadge(screen))
    expect(before, '前提：角标是数字').toBeGreaterThan(0)
    await screen.getByRole('button', { name: '加入购物车' }).first().click()
    await expect.poll(() => cartBadge(screen)).toBe(String(before + 1))
  })
})
