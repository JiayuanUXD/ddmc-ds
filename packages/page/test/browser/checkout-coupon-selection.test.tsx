import { expect, it } from 'vitest'
import { renderRealPage } from './real-page.js'

it('首次默认最大优惠，确认后回显；未确认的修改和已确认空选择都不会被重新优化覆盖', async () => {
  const screen = await renderRealPage('checkout', 'coupon-select')
  const summary = () => screen.container.ownerDocument.querySelector('[data-part="coupon-selection-summary"]')!.textContent
  const ordinary = screen.getByRole('checkbox', { name: '选择这是优惠券名称', exact: true })
  const extra = screen.getByRole('checkbox', { name: '选择火锅咕嘟咕嘟券', exact: true })
  const otherExtra = screen.getByRole('checkbox', { name: '选择会员叠加商品券', exact: true })
  const entry = screen.getByRole('button', { name: /^优惠券/ })
  const confirm = screen.getByRole('button', { name: '确定', exact: true })
  const closed = () => {
    const sheet = screen.container.ownerDocument.querySelector<HTMLElement>('[data-ddmc-component="Sheet"]')
    return !sheet || sheet.dataset.ddmcSheetMotion === 'hidden'
  }
  await expect.element(ordinary).toBeChecked()
  await expect.element(extra).toBeChecked()
  expect(summary()).toContain('已选中最大优惠')
  expect(summary()).toContain('共抵扣¥3.20')
  await otherExtra.click()
  expect(summary()).toContain('共抵扣¥2.80')
  await confirm.click()
  await expect.poll(closed).toBe(true)
  await entry.click()
  await expect.element(otherExtra).toBeChecked()
  await expect.element(extra).not.toBeChecked()
  await extra.click()
  await screen.getByRole('button', { name: '关闭', exact: true }).click()
  await expect.poll(closed).toBe(true)
  await entry.click()
  await expect.element(otherExtra).toBeChecked()
  await expect.element(extra).not.toBeChecked()
  await ordinary.click()
  await otherExtra.click()
  expect(summary()).toBe('使用配送券1张、包装券1张使用最大优惠')
  await confirm.click()
  await expect.poll(closed).toBe(true)
  const saved = screen.container.querySelector('[data-ddmc-block="CheckoutPriceDetail"]')!
  const row = [...saved.querySelectorAll('[data-part="row"]')].find(el => el.textContent?.startsWith('优惠券'))!
  expect(row.textContent).toBe('优惠券已选2张优惠券')
  await entry.click()
  expect(summary()).not.toMatch(/¥|抵扣/)
  await screen.getByRole('checkbox', { name: '选择免配送费优惠券', exact: true }).click()
  await screen.getByRole('checkbox', { name: '选择免包装费优惠券', exact: true }).click()
  await confirm.click()
  await expect.poll(closed).toBe(true)
  await entry.click()
  expect(summary()).toBe('请选择优惠券使用最大优惠')
  await expect.element(ordinary).not.toBeChecked()
  await expect.element(extra).not.toBeChecked()
})
