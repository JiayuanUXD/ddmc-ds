import { MemoryRouter, useLocation } from 'react-router'
import { expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { PreviewPage } from '../../src/preview/PreviewPage.js'

function Location() {
  return <output data-testid="location">{useLocation().search}</output>
}

for (const skin of ['One', 'Two', 'Three']) {
  it(`首页券弹窗${skin}去使用后返回首页，不恢复弹窗状态`, async () => {
    const screen = await render(<MemoryRouter initialEntries={['/preview.html?kind=page&id=home&state=couponModal' + skin]}><PreviewPage /><Location /></MemoryRouter>)
    await screen.getByRole('button', { name: '去使用', exact: true }).first().click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('id=coupon-gather')
    await screen.getByRole('button', { name: '返回', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('id=home')
    expect(screen.getByTestId('location').element().textContent).not.toContain('state=')
    expect(screen.container.querySelector('.home-coupon-modal')).toBeNull()
  })
}

it('优惠券页进入凑单后返回优惠券页；直接打开凑单页也有返回兜底', async () => {
  const screen = await render(<MemoryRouter initialEntries={['/preview.html?kind=page&id=coupons']}><PreviewPage /><Location /></MemoryRouter>)
  await screen.getByRole('button', { name: '去使用', exact: true }).first().click()
  await expect.element(screen.getByTestId('location')).toHaveTextContent('id=coupon-gather')
  await screen.getByRole('button', { name: '返回', exact: true }).click()
  await expect.element(screen.getByTestId('location')).toHaveTextContent('id=coupons')
  await screen.unmount()
  const direct = await render(<MemoryRouter initialEntries={['/preview.html?kind=page&id=coupon-gather']}><PreviewPage /><Location /></MemoryRouter>)
  await direct.getByRole('button', { name: '返回', exact: true }).click()
  await expect.element(direct.getByTestId('location')).toHaveTextContent('id=coupons')
})
