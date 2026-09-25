import type { Demo } from '@ddmc-ds/ui'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, demos } from '../../src/index.js'

const blockDemoSets: Array<[string, Demo[]]> = [
  ['product-gallery', demos.ProductGallery!],
  ['product-summary', demos.ProductSummary!],
  ['promo-bar', demos.PromoBar!],
  ['service-bar', demos.ServiceBar!],
  ['bottom-action-bar', demos.BottomActionBar!],
]

describe('楼层示例截图基准（375 宽视口）', () => {
  for (const [kebabName, list] of blockDemoSets) {
    it(`${kebabName}：第一个示例`, async () => {
      await page.viewport(375, 812)
      const demo = list[0]!
      const screen = await render(<>{demo.render()}</>)
      await expect.element(screen.locator).toMatchScreenshot(`${kebabName}-${demo.name}`)
    })
  }
})

describe('骨架示例截图基准（375 宽视口）', () => {
  it('secondary：完整商详预览（首屏楼层 + 底部加购栏）', async () => {
    await page.viewport(375, 812)
    const demo = demos.SecondaryTemplate![0]!
    const screen = await render(<>{demo.render()}</>)
    await expect.element(screen.locator).toMatchScreenshot('template-secondary-default')
  })

  it('sheet：半屏面板骨架', async () => {
    await page.viewport(375, 812)
    const demo = demos.SheetTemplate![0]!
    const screen = await render(<>{demo.render()}</>)
    await expect.element(screen.locator).toMatchScreenshot('template-sheet-default')
  })
})

describe('BottomActionBar 交互', () => {
  it('点击「加入购物车」触发 emit("add")', async () => {
    const emit = vi.fn()
    const screen = await render(<>{blocks.BottomActionBar.render({ cartCount: 0 }, { id: 'bar-1', emit })}</>)
    await screen.getByRole('button', { name: '加入购物车' }).click()
    expect(emit).toHaveBeenCalledWith('add')
  })

  it('点击购物车图标触发 emit("cart")', async () => {
    const emit = vi.fn()
    const screen = await render(<>{blocks.BottomActionBar.render({ cartCount: 2 }, { id: 'bar-1', emit })}</>)
    await screen.getByRole('button', { name: '购物车', exact: true }).click()
    expect(emit).toHaveBeenCalledWith('cart')
  })
})
