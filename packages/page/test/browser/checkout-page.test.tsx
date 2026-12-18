// 接手 T12（复验收重要-4：提单页结构与帧不符；重要-9：「尽快送达」只弹 toast；D-2 按帧补齐）：真实提单页（content/pages/checkout）
// 按 Figma AJikPirZmrpaP59L6Gqhnn 帧「提单页」25720:188895 的模块顺序渲染，绑定按 P9 都有真实动作。
// 取数依据：docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md §1.1。
//   帧里的模块顺序（Frame 59 25720:188897 自上而下）：头部 25720:188898 → 通知条 25720:188906 → 收货地址模块 25720:188907 →
//   甬道商卡 25720:188929 → 绿卡会员 25720:188930 → 价格明细模块 25720:188948；支付栏 25720:189033 固定在底部。
import { describe, expect, it } from 'vitest'
import type { RenderResult } from 'vitest-browser-react'
import { renderRealPage } from './real-page.js'

function blockOrder(screen: RenderResult, slot: 'content' | 'footer'): string[] {
  const all = [...screen.container.querySelectorAll('[data-ddmc-block]')]
  const footerBlocks = new Set(['CheckoutPayBar'])
  return all.map((el) => el.getAttribute('data-ddmc-block')!).filter((name) => (slot === 'footer' ? footerBlocks.has(name) : !footerBlocks.has(name)))
}

const bodyText = (screen: RenderResult) => screen.container.ownerDocument.body.textContent ?? ''

describe('真实提单页（content/pages/checkout）按帧 25720:188895 补齐', () => {
  it('楼层顺序等于帧里的模块顺序：PageNotice、CheckoutAddressDelivery、OrderItemCorridor、CheckoutMemberCard、CheckoutPriceDetail + 底部 CheckoutPayBar', async () => {
    const screen = await renderRealPage('checkout')
    expect(blockOrder(screen, 'content')).toEqual(['PageNotice', 'CheckoutAddressDelivery', 'OrderItemCorridor', 'CheckoutMemberCard', 'CheckoutPriceDetail'])
    expect(blockOrder(screen, 'footer')).toEqual(['CheckoutPayBar'])
  })

  it('头部：浅色状态栏、白色返回箭头与白色标题「确认订单」，背后是渐变背景（含 #00B740）', async () => {
    const screen = await renderRealPage('checkout')
    // 状态栏的颜色写在时间文字与图标上（ui StatusBar），不在根节点：量时间「9:41」
    const statusBar = screen.container.querySelector('[data-ddmc-component="StatusBar"]') as HTMLElement
    const statusTime = [...statusBar.querySelectorAll('span')].find((el) => el.textContent === '9:41')!
    expect(getComputedStyle(statusTime).color, '浅色状态栏（白字）').toBe('rgb(255, 255, 255)')
    const title = screen.getByText('确认订单', { exact: true }).element()
    expect(getComputedStyle(title).color).toBe('rgb(255, 255, 255)')
    const back = screen.getByRole('button', { name: '返回' }).element()
    const arrow = back.querySelector('[data-ddmc-component="Icon"]')!
    expect(getComputedStyle(arrow).color).toBe('rgb(255, 255, 255)')
    const backdrop = screen.container.querySelector('[data-part="header-backdrop"]') as HTMLElement
    expect(backdrop, '渲染了渐变背景层').toBeTruthy()
    expect(getComputedStyle(backdrop).backgroundImage).toContain('rgb(0, 183, 64)')
  })

  it('点「尽快送达（预计18:30）」→ 打开选择送达时间真实浮层（Figma 25720:191016）', async () => {
    const screen = await renderRealPage('checkout')
    await screen.getByRole('button', { name: '尽快送达（预计18:30）' }).click()
    await expect.poll(() => bodyText(screen).includes('选择送达时间') && bodyText(screen).includes('尽快送达（大约15:23）')).toBe(true)
  })

  it('点地址 → 打开选择收货地址真实浮层（Figma 25720:189849）', async () => {
    const screen = await renderRealPage('checkout')
    await screen.getByRole('button', { name: '选择收货地址' }).click()
    await expect.poll(() => bodyText(screen).includes('叮咚买菜总部外卖架上') && bodyText(screen).includes('添加新地址')).toBe(true)
  })

  it('绿卡会员的勾选是 checkbox，点击后 aria-checked 真的切换（页面变量 greenCardChecked）', async () => {
    const screen = await renderRealPage('checkout')
    const box = screen.getByRole('checkbox', { name: '勾选续费绿卡会员' })
    expect(box.element().getAttribute('aria-checked')).toBe('true')
    await box.click()
    await expect.element(box).toHaveAttribute('aria-checked', 'false')
    await box.click()
    await expect.element(box).toHaveAttribute('aria-checked', 'true')
  })

  it('余额开关点击后真的切换（页面变量 useBalance）', async () => {
    const screen = await renderRealPage('checkout')
    const toggle = screen.getByRole('switch', { name: '用通用余额抵扣' })
    expect(toggle.element().getAttribute('aria-checked')).toBe('true')
    await toggle.click()
    await expect.element(toggle).toHaveAttribute('aria-checked', 'false')
  })

  it('通知条关闭后真的不显示（页面变量 noticeVisible）', async () => {
    const screen = await renderRealPage('checkout')
    await screen.getByRole('button', { name: '关闭通知' }).click()
    await expect.poll(() => screen.container.querySelector('[data-ddmc-block="PageNotice"]')?.textContent ?? '').toBe('')
  })

  it('「立即支付」→ navigate order-detail（提示「将跳转到 order-detail」）', async () => {
    const screen = await renderRealPage('checkout')
    await screen.getByRole('button', { name: '立即支付' }).click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 order-detail')).toBe(true)
  })

  it('返回 → navigate cart；点商品图 → navigate product-detail', async () => {
    const screen = await renderRealPage('checkout')
    await screen.getByRole('button', { name: '返回' }).click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 cart')).toBe(true)
    await screen.getByRole('button', { name: '查看元气森林气泡水' }).first().click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 product-detail')).toBe(true)
  })

  it('「站点自提」页签没有内容设计（Q7 取 C）：渲染但不绑定，不是可交互控件', async () => {
    const screen = await renderRealPage('checkout')
    const pickup = screen.getByText('站点自提', { exact: true }).element()
    expect(pickup.closest('button')).toBeNull()
  })

  it('命名状态覆盖 4 个提单浮层画板（25720:191016 / 25720:189849 / 25720:189272 / 25720:191187）', async () => {
    const { pageConfigSchema } = await import('../../src/schema.js')
    const raw = (await import('../../../../content/pages/checkout/page.json')).default
    expect(Object.keys(pageConfigSchema.parse(raw).states ?? {})).toEqual(['selectDeliveryTime', 'selectAddress', 'orderRemark', 'viewItems', 'coupon-select', 'coupon-unavailable', 'coupon-empty'])
  })
})
