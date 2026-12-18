import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { DeviceProvider, clearToast } from '@ddmc-ds/ui'
import { couponCenterHeaderBlock } from '../../src/coupon-center-header/index.js'
import { demoBlockContext } from '../../src/define.js'

afterEach(() => clearToast())

function RedemptionExample({ status, message, submit }: { status: 'error' | 'success'; message?: string; submit: (payload: { code: string }) => void }) {
  const [version, setVersion] = useState(0)
  return <DeviceProvider>{couponCenterHeaderBlock.render(couponCenterHeaderBlock.props.parse({ redemptionStatus: status, redemptionMessage: message, redemptionVersion: version }), demoBlockContext('redeem', (event, ...args) => {
    if (event === 'redeemSubmit') { submit(args[0] as { code: string }); setVersion(value => value + 1) }
  }))}</DeviceProvider>
}

it('兑换按钮始终可用，打开聚焦输入框，空码不发请求且保留抽屉', async () => {
  const submit = vi.fn()
  const screen = await render(<RedemptionExample status="error" submit={submit} />)
  const heights: number[] = []
  let sampling = true
  const sampleHeight = () => {
    const body = screen.container.ownerDocument.querySelector<HTMLElement>('.ddmc-sheet-body')
    if (body?.offsetHeight) heights.push(body.offsetHeight)
    if (sampling) requestAnimationFrame(sampleHeight)
  }
  requestAnimationFrame(sampleHeight)
  await screen.getByRole('button', { name: '优惠券兑换', exact: true }).click()
  await expect.element(screen.getByRole('textbox', { name: '兑换码', exact: true })).toHaveFocus()
  await expect.element(screen.getByRole('img', { name: '键盘（示意）', exact: true })).toBeVisible()
  sampling = false
  expect(heights.length).toBeGreaterThan(0)
  expect(new Set(heights).size).toBe(1)
  const keyboard = screen.getByRole('img', { name: '键盘（示意）', exact: true }).element()
  const redeem = screen.getByRole('button', { name: '立即兑换', exact: true }).element()
  expect(redeem.getBoundingClientRect().bottom).toBeLessThanOrEqual(keyboard.getBoundingClientRect().top)
  expect(keyboard.closest('[data-ddmc-component="Sheet"]')!.querySelectorAll('[data-ddmc-component="HomeIndicator"]')).toHaveLength(1)
  await expect.element(screen.getByRole('button', { name: '立即兑换', exact: true })).toBeEnabled()
  await screen.getByRole('textbox', { name: '兑换码' }).fill('   ')
  await screen.getByRole('button', { name: '立即兑换', exact: true }).click()
  await expect.element(screen.getByText('请输入兑换码', { exact: true })).toBeVisible()
  expect(submit).not.toHaveBeenCalled()
  await expect.element(screen.getByRole('textbox', { name: '兑换码' })).toBeVisible()
  await expect.element(screen.getByRole('img', { name: '键盘（示意）', exact: true })).toBeVisible()
})

it('失败使用后端文案，缺省时兜底，连续相同失败仍反馈', async () => {
  const submit = vi.fn()
  const screen = await render(<RedemptionExample status="error" submit={submit} />)
  await screen.getByRole('button', { name: '优惠券兑换', exact: true }).click()
  await screen.getByRole('textbox', { name: '兑换码' }).fill(' WRONG ')
  await screen.getByRole('button', { name: '立即兑换', exact: true }).click()
  await expect.element(screen.getByText('兑换码错误', { exact: true })).toBeVisible()
  expect(submit).toHaveBeenLastCalledWith({ code: 'WRONG' })
  clearToast()
  await screen.getByRole('button', { name: '立即兑换', exact: true }).click()
  await expect.element(screen.getByText('兑换码错误', { exact: true })).toBeVisible()
  expect(submit).toHaveBeenCalledTimes(2)
  await screen.rerender(<RedemptionExample status="error" message="兑换码已失效" submit={submit} />)
  await screen.getByRole('button', { name: '立即兑换', exact: true }).click()
  await expect.element(screen.getByText('兑换码已失效', { exact: true })).toBeVisible()
})

it('成功关闭抽屉并在原页面显示成功toast，重新打开会清空输入', async () => {
  const screen = await render(<RedemptionExample status="success" submit={vi.fn()} />)
  await screen.getByRole('button', { name: '优惠券兑换', exact: true }).click()
  await screen.getByRole('textbox', { name: '兑换码' }).fill('ANY-CODE')
  await screen.getByRole('button', { name: '立即兑换', exact: true }).click()
  await expect.element(screen.getByText('兑换成功', { exact: true })).toBeVisible()
  await expect.poll(() => {
    const sheet = document.querySelector<HTMLElement>('[data-ddmc-component="Sheet"]')
    return !sheet || sheet.dataset.ddmcSheetMotion === 'hidden'
  }).toBe(true)
  await screen.getByRole('button', { name: '优惠券兑换', exact: true }).click()
  await expect.element(screen.getByRole('textbox', { name: '兑换码' })).toHaveValue('')
  await expect.element(screen.getByRole('textbox', { name: '兑换码' })).toHaveFocus()
  await expect.element(screen.getByRole('img', { name: '键盘（示意）', exact: true })).toBeVisible()
})


it('无外部事件绑定时，兑换入口仍真实打开抽屉并提供兜底反馈', async () => {
  const screen = await render(<DeviceProvider>{couponCenterHeaderBlock.render(couponCenterHeaderBlock.props.parse({}), { id: 'local', emit: () => {}, handler: () => undefined })}</DeviceProvider>)
  await screen.getByRole('button', { name: '优惠券兑换', exact: true }).click()
  await expect.element(screen.getByRole('textbox', { name: '兑换码' })).toHaveFocus()
  await screen.getByRole('textbox', { name: '兑换码' }).fill('EXAMPLE')
  await screen.getByRole('button', { name: '立即兑换', exact: true }).click()
  await expect.element(screen.getByText('兑换码错误', { exact: true })).toBeVisible()
})
