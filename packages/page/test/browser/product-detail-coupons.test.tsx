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

    await expand.first().click()
    await expect.poll(() => expand.elements().length).toBe(1)
    expect(screen.getByRole('button', { name: '去使用' }).elements().length).toBe(useBefore + 1)
  })
})
