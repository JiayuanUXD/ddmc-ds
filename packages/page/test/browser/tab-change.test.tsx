// 整体评审 I-1：只切选中态、页面内容不变是假跳页——四个一级页的 tabChange 现在是 set activeTab + navigate { $event: "page" }，
// 点完「分类」除了选中态，还要提示「将跳转到 category」（跨页未实现，D4 的诚实写法）。
// 接手 T4（评审 I6：tabChange 只有类型测试）：在真实页面里点底部 TabBar，断言 tab 真的切换了——页面配置把 tabChange 绑成
// `set activeTab = $event.key`，骨架的 activeTab 取自页面变量，点完「分类」它应当变成选中、原来的 tab 变成未选中。
// 楼层层面的「点 → 载荷」在 packages/blocks/test/browser/template-events.test.tsx。
import { describe, expect, it } from 'vitest'
import { renderRealPage } from './real-page.js'

function selectedOf(tab: Element): string | null {
  return tab.getAttribute('aria-selected')
}

describe('真实页面：点底部 TabBar 的「分类」，选中项真的切换（页面变量 activeTab 跟着变）', () => {
  it('购物车页（content/pages/cart）：「分类」变成 aria-selected="true"，「购物车」变成 "false"', async () => {
    const screen = await renderRealPage('cart')
    const category = screen.getByRole('tab', { name: '分类' })
    const cart = screen.getByRole('tab', { name: '购物车' })
    expect(selectedOf(cart.element()), '前提：初始选中「购物车」').toBe('true')
    expect(selectedOf(category.element())).toBe('false')

    await category.click()

    await expect.element(category).toHaveAttribute('aria-selected', 'true')
    await expect.element(cart).toHaveAttribute('aria-selected', 'false')
    await expect.poll(() => document.body.textContent?.includes('将跳转到 category')).toBe(true)
  })

  it('首页（content/pages/home）：同样的切换——「分类」选中，「首页」取消选中', async () => {
    const screen = await renderRealPage('home')
    const category = screen.getByRole('tab', { name: '分类' })
    const home = screen.getByRole('tab', { name: '首页' })
    expect(selectedOf(home.element()), '前提：初始选中「首页」').toBe('true')

    await category.click()

    await expect.element(category).toHaveAttribute('aria-selected', 'true')
    await expect.element(home).toHaveAttribute('aria-selected', 'false')
    await expect.poll(() => document.body.textContent?.includes('将跳转到 category')).toBe(true)
  })

  it('四个一级页的 tabChange 都是 set activeTab + navigate { $event: "page" }；「我的」页点「首页」提示「将跳转到 home」', async () => {
    for (const id of ['home', 'category', 'cart', 'profile']) {
      const raw = (await import(`../../../../content/pages/${id}/page.json`)).default as { template: { on: { tabChange: unknown } } }
      expect(raw.template.on.tabChange, id).toEqual([
        { action: 'set', var: 'activeTab', value: { $event: 'key' } },
        { action: 'navigate', to: { $event: 'page' } },
      ])
    }
    const screen = await renderRealPage('profile')
    await screen.getByRole('tab', { name: '首页' }).click()
    await expect.poll(() => document.body.textContent?.includes('将跳转到 home')).toBe(true)
  })
})
