// 接手 T7（商详「领取成功」只弹 toast）：商详优惠浮层里的 CouponList 读页面变量 claimedCouponIds，点券的按钮 → claim 载荷带
// 点击之后完整的 claimedIds → 页面 set claimedCouponIds → 这张券的按钮变成「去使用」。用「看优惠」状态直接打开浮层。
import { describe, expect, it } from 'vitest'
import { renderRealPage } from './real-page.js'

describe('真实商详页（content/pages/product-detail）：领券后按钮变「去使用」', () => {
  it('会员专享券点「立即膨胀」→ 这一张变「去使用」，另一张仍是「立即膨胀」', async () => {
    const screen = await renderRealPage('product-detail', 'viewCoupons')
    const expand = screen.getByRole('button', { name: '立即膨胀' })
    await expect.poll(() => expand.elements().length).toBe(2)
    const useBefore = screen.getByRole('button', { name: '去使用' }).elements().length
    const stampsBefore = screen.container.querySelectorAll('img[alt="已膨胀"]').length

    await expand.first().click()
    await expect.poll(() => expand.elements().length).toBe(1)
    expect(screen.container.querySelectorAll('img[alt="已膨胀"]').length).toBe(stampsBefore + 1)
    expect(screen.getByRole('button', { name: '去使用' }).elements().length).toBe(useBefore)
  })
})

// 接手 T8 先做的 T7 遗留小项 2（评审 Minor 2）：「去使用」原来仍发 claim、写进同一个值，点了没反应。现在 CouponList 在按钮处于
// 「去使用」时发 use（{ couponId }），商详页把 use 绑到 navigate category（去逛商品），导出页会提示「将跳转到 category」。
describe('真实商详页：「去使用」跳转到分类页', () => {
  it('可用券点「去使用」→ 提示「将跳转到 category」', async () => {
    const screen = await renderRealPage('product-detail', 'viewCoupons')
    const use = screen.getByRole('button', { name: '去使用' })
    await expect.poll(() => use.elements().length).toBeGreaterThan(0)
    await use.first().click()
    await expect.poll(() => screen.container.ownerDocument.body.textContent?.includes('将跳转到 category')).toBe(true)
  })

  it('领券后变成「去使用」的那一张，再点也跳转到分类页', async () => {
    const screen = await renderRealPage('product-detail', 'viewCoupons')
    const expand = screen.getByRole('button', { name: '立即膨胀' })
    await expect.poll(() => expand.elements().length).toBe(2)
    const before = screen.getByRole('button', { name: '去使用' }).elements().length
    await expand.first().click()
    await expect.poll(() => expand.elements().length).toBe(1)
    const use = screen.getByRole('button', { name: '去使用' })
    expect(use.elements().length).toBe(before)
    await use.first().click()
    await expect.poll(() => screen.container.ownerDocument.body.textContent?.includes('将跳转到 category')).toBe(true)
  })
})

// 整体评审 I-3：商详底栏「收藏」只换图标颜色，读屏读不出状态——现在 aria-pressed 跟着页面变量 favorited 变
describe('真实商详页：底栏「收藏」的收藏状态报给读屏', () => {
  it('初始 aria-pressed="false"；点一下（toggle favorited）变 "true"，再点变回 "false"', async () => {
    const screen = await renderRealPage('product-detail')
    const star = screen.getByRole('button', { name: '收藏' })
    await expect.element(star).toHaveAttribute('aria-pressed', 'false')
    await star.click()
    await expect.element(star).toHaveAttribute('aria-pressed', 'true')
    await star.click()
    await expect.element(star).toHaveAttribute('aria-pressed', 'false')
  })
})
