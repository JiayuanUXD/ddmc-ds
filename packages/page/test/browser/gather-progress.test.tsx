import { expect, it } from 'vitest'
import { renderRealPage } from './real-page.js'

it.each(['default', 'discount', 'quantityReduction', 'countDiscount', 'multiBuy'])('凑单%s加购按金额或件数更新，达标不再显示还差0，购物车件数连续增加', async state => {
  const screen = await renderRealPage('cart-gather', state)
  const quantity = ['quantityReduction', 'countDiscount', 'multiBuy'].includes(state)
  const promotion = screen.container.querySelector('[data-part="gather-promotion"]')!
  const cart = screen.getByRole('button', { name: '购物车', exact: true }).element()
  expect(promotion.textContent).toContain(quantity ? '还差2件' : '还差39元')
  expect(cart.textContent?.trim()).toBe('10')
  const add = screen.getByRole('button', { name: '抢购', exact: true }).first()
  await add.click()
  await expect.poll(() => promotion.textContent).toContain(quantity ? '还差1件' : '还差11.1元')
  expect(cart.textContent?.trim()).toBe('11')
  await add.click()
  await expect.poll(() => promotion.textContent).not.toContain('还差')
  expect(cart.textContent?.trim()).toBe('12')
})
