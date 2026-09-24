import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { AddToCartBar } from '../../src/add-to-cart-bar/AddToCartBar.js'
import { addToCartBarDemos } from '../../src/add-to-cart-bar/index.js'
import { couponCardDemos } from '../../src/coupon-card/index.js'
import { mindBeltDemos } from '../../src/mind-belt/index.js'
import { priceDemos } from '../../src/price/index.js'
import type { Demo } from '@ddmc-ds/ui'

describe('AddToCartBar 交互', () => {
  it('点击「加入购物车」触发 onAdd', async () => {
    const onAdd = vi.fn()
    const screen = await render(<AddToCartBar cartCount={0} onAdd={onAdd} />)
    await screen.getByRole('button', { name: '加入购物车' }).click()
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('缺货时点击不触发 onAdd', async () => {
    const onAdd = vi.fn()
    const screen = await render(<AddToCartBar cartCount={0} outOfStock onAdd={onAdd} />)
    // force：绕过 Playwright 的可操作性检查，直接派发点击——验证浏览器对原生 disabled 按钮
    // 本身就不派发 click 事件（而不仅仅是测试工具跳过了点击）
    await screen.getByRole('button', { name: '到货提醒' }).click({ force: true })
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('点击购物车图标触发 onCart', async () => {
    const onCart = vi.fn()
    const screen = await render(<AddToCartBar cartCount={2} onCart={onCart} />)
    // exact：默认的子串匹配会连"加入购物车"主按钮也算作命中，需要精确匹配这个图标入口自己的无障碍名
    await screen.getByRole('button', { name: '购物车', exact: true }).click()
    expect(onCart).toHaveBeenCalledTimes(1)
  })
})

const demoSets: Array<[string, Demo[]]> = [
  ['price', priceDemos],
  ['mind-belt', mindBeltDemos],
  ['coupon-card', couponCardDemos],
  ['add-to-cart-bar', addToCartBarDemos],
]

describe('组件示例截图基准（375 宽视口）', () => {
  for (const [kebabName, demos] of demoSets) {
    it(`${kebabName}：第一个示例`, async () => {
      await page.viewport(375, 812)
      const demo = demos[0]!
      const screen = await render(<>{demo.render()}</>)
      await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
    })
  }
})
