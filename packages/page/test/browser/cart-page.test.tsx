// 接手 T7（评审 C4、复验收 §3 C4：购物车 +/勾选/全选只弹 toast；复验收 §4 次要-6：勾选用了单选语义）：在真实购物车页里点，
// 断言数量、勾选、合计、已减、件数、TabBar 角标真的变了。页面配置把数量与勾选放进页面变量（cartQuantities、cartCheckedIds），
// CartItemGroup 与 CartSettleBar 都读这两个变量，结算栏按整数分实时计算。
//
// mock（content/mocks/cart.json，标题与图片按 ddds src/dev/pages/购物车.tsx 对上）：
//   c1 元气森林气泡水乳酸菌味 1瓶   售价 8.90  划线 12.80  数量 2  已选
//   c2 海鲜捞汁（升级版本）500ml    售价 19.90 划线 20.89  数量 1  已选
// 算式：合计 = Σ 已选商品售价 × 数量；已减 = Σ 已选且有划线价的 (划线价 − 售价) × 数量；件数 = Σ 已选数量；角标 = Σ 全部商品数量
//   默认：合计 = 8.90×2 + 19.90×1 = 17.80 + 19.90 = 37.70；已减 = (12.80−8.90)×2 + (20.89−19.90)×1 = 7.80 + 0.99 = 8.79；件数 = 2+1 = 3；角标 3
//   c1 加一（2→3）：合计 = 8.90×3 + 19.90 = 26.70 + 19.90 = 46.60；已减 = 3.90×3 + 0.99 = 11.70 + 0.99 = 12.69；件数 4；角标 4
//   取消勾选 c2：合计 = 8.90×2 = 17.80；已减 = 3.90×2 = 7.80；件数 2；角标仍 3（角标是购物车里的总件数，与勾选无关）
import { describe, expect, it } from 'vitest'
import type { RenderResult } from 'vitest-browser-react'
import { renderRealPage } from './real-page.js'

const C1 = '元气森林气泡水乳酸菌味 1瓶'
const C2 = '海鲜捞汁（升级版本）500ml'

function settleBar(screen: RenderResult): Element {
  const el = screen.container.querySelector('[data-ddmc-block="CartSettleBar"]')
  if (!el) throw new Error('没有渲染结算栏')
  return el
}

/** 结算栏的合计（Price 的文字，如 ¥37.70）、已减文案、去结算按钮文字 */
function settleTexts(screen: RenderResult) {
  const bar = settleBar(screen)
  const total = bar.querySelector('[data-ddmc-component="Price"]')?.textContent ?? ''
  const button = [...bar.querySelectorAll('button')].find((b) => b.textContent?.includes('去结算'))
  return { total, text: bar.textContent ?? '', button: button?.textContent ?? '', buttonDisabled: button?.disabled ?? false }
}

function quantityOf(screen: RenderResult, title: string): string {
  const plus = screen.getByRole('button', { name: `增加${title}数量` }).element()
  return plus.parentElement?.querySelector('[aria-live]')?.textContent ?? ''
}

function cartBadge(screen: RenderResult): string {
  const tab = screen.getByRole('tab', { name: /购物车/ }).element()
  return tab.querySelector('[data-ddmc-component="Badge"]')?.textContent ?? ''
}

describe('真实购物车页（content/pages/cart）：数量、勾选、全选、清空失效都是真交互', () => {
  it('默认：数量与 mock 一致；合计 ¥37.70、已减 ¥8.79、去结算(3)、角标 3', async () => {
    const screen = await renderRealPage('cart')
    expect(quantityOf(screen, C1)).toBe('2')
    expect(quantityOf(screen, C2)).toBe('1')
    const s = settleTexts(screen)
    expect(s.total).toBe('¥37.70')
    expect(s.text).toContain('已减¥8.79')
    expect(s.button).toBe('去结算(3)')
    expect(cartBadge(screen)).toBe('3')
  })

  it(`点「增加${C1}数量」：数量 2→3，合计 ¥46.60、已减 ¥12.69、去结算(4)，TabBar 角标 3→4`, async () => {
    const screen = await renderRealPage('cart')
    await screen.getByRole('button', { name: `增加${C1}数量` }).click()
    await expect.poll(() => quantityOf(screen, C1)).toBe('3')
    expect(quantityOf(screen, C2)).toBe('1')
    const s = settleTexts(screen)
    expect(s.total).toBe('¥46.60')
    expect(s.text).toContain('已减¥12.69')
    expect(s.button).toBe('去结算(4)')
    expect(cartBadge(screen)).toBe('4')
  })

  it(`点 c2 的勾选：aria-checked 变 false，合计只剩 c1（¥17.80、已减 ¥7.80、去结算(2)）`, async () => {
    const screen = await renderRealPage('cart')
    const box = screen.getByRole('checkbox', { name: `勾选${C2}` })
    expect(box.element().getAttribute('aria-checked')).toBe('true')
    await box.click()
    await expect.element(box).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('checkbox', { name: `勾选${C1}` }).element().getAttribute('aria-checked')).toBe('true')
    const s = settleTexts(screen)
    expect(s.total).toBe('¥17.80')
    expect(s.text).toContain('已减¥7.80')
    expect(s.button).toBe('去结算(2)')
    expect(screen.getByRole('checkbox', { name: '全选购物车所有商品' }).element().getAttribute('aria-checked')).toBe('false')
  })

  it('全选：先取消 c2 → 点全选两个都选中；再点全选 → 都不选中，「去结算」不可用', async () => {
    const screen = await renderRealPage('cart')
    const all = screen.getByRole('checkbox', { name: '全选购物车所有商品' })
    const c1 = screen.getByRole('checkbox', { name: `勾选${C1}` })
    const c2 = screen.getByRole('checkbox', { name: `勾选${C2}` })
    await c2.click()
    await expect.element(all).toHaveAttribute('aria-checked', 'false')

    await all.click()
    await expect.element(all).toHaveAttribute('aria-checked', 'true')
    await expect.element(c1).toHaveAttribute('aria-checked', 'true')
    await expect.element(c2).toHaveAttribute('aria-checked', 'true')
    expect(settleTexts(screen).total).toBe('¥37.70')

    await all.click()
    await expect.element(all).toHaveAttribute('aria-checked', 'false')
    await expect.element(c1).toHaveAttribute('aria-checked', 'false')
    await expect.element(c2).toHaveAttribute('aria-checked', 'false')
    const s = settleTexts(screen)
    expect(s.total).toBe('¥0.00')
    expect(s.text).not.toContain('已减')
    expect(s.button).toBe('去结算')
    expect(s.buttonDisabled).toBe(true)
  })

  it('「含失效商品」状态下点「清空失效商品」→ 失效区消失', async () => {
    const screen = await renderRealPage('cart', 'expired')
    expect(screen.container.textContent).toContain('失效商品 (1)')
    await screen.getByRole('button', { name: '清空失效商品' }).click()
    await expect.poll(() => screen.container.textContent?.includes('失效商品 (')).toBe(false)
    expect([...screen.container.querySelectorAll('button')].some((b) => b.textContent === '清空失效商品')).toBe(false)
  })

  it('「购物车空态」下没有商品可选：「全选」不可交互（aria-disabled、不是按钮、Tab 不到），而不是点了没反应（接手 T16 逐页点击发现）', async () => {
    const screen = await renderRealPage('cart', 'empty')
    const all = screen.getByRole('checkbox', { name: '全选购物车所有商品' }).element()
    expect(all.tagName).not.toBe('BUTTON')
    expect(all.getAttribute('aria-disabled')).toBe('true')
    expect(all.getAttribute('aria-checked')).toBe('false')
    expect((all as HTMLElement).tabIndex).toBe(-1)
  })

  it('页面里没有 role="radio" 的勾选控件（多选用 checkbox 语义）', async () => {
    const screen = await renderRealPage('cart')
    expect(screen.container.querySelectorAll('[role="radio"]').length).toBe(0)
    expect(screen.container.querySelectorAll('[role="checkbox"]').length).toBe(3)
  })
})

// 接手 T8 先做的 T7 遗留小项 1（评审 Minor 1）：头部「还差 X 元免配送费」原来是写死的 mock（「还差 10.5 元」），与实时合计矛盾。
// 现在 CartHeader 与结算栏读同一组变量，按整数分算：差额 = 门槛 − Σ 已选售价 × 数量；门槛 39 元是示例值（ddds 购物车页没有免配送费门槛）。
//   默认：39.00 − 37.70 = 1.30 → 「还差 1.30 元免配送费」，有「去凑单」
//   c1 加一：46.60 ≥ 39 → 「已免配送费」，没有「去凑单」
//   取消勾选 c2：39.00 − 17.80 = 21.20 → 「还差 21.20 元免配送费」
function headerText(screen: RenderResult): string {
  const el = screen.container.querySelector('[data-ddmc-block="CartHeader"]')
  if (!el) throw new Error('没有渲染购物车头部')
  return el.textContent ?? ''
}

describe('真实购物车页：头部免配送费差额随合计实时变化', () => {
  it('默认「还差 1.30 元免配送费」；c1 加一后「已免配送费」且没有「去凑单」', async () => {
    const screen = await renderRealPage('cart')
    expect(headerText(screen)).toContain('还差 1.30 元免配送费')
    expect(headerText(screen)).toContain('去凑单')

    await screen.getByRole('button', { name: `增加${C1}数量` }).click()
    await expect.poll(() => headerText(screen)).toContain('已免配送费')
    expect(headerText(screen)).not.toContain('还差')
    expect(headerText(screen)).not.toContain('去凑单')
  })

  it('取消勾选 c2：「还差 21.20 元免配送费」', async () => {
    const screen = await renderRealPage('cart')
    await screen.getByRole('checkbox', { name: `勾选${C2}` }).click()
    await expect.poll(() => headerText(screen)).toContain('还差 21.20 元免配送费')
  })
})
