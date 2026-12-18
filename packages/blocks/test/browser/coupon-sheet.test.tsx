import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DeviceProvider } from '@ddmc-ds/ui'
import { sheetTemplate } from '../../src/templates/sheet/index.js'
import { couponCenterFooterBlock } from '../../src/coupon-center-footer/index.js'
import { secondaryTemplate } from '../../src/templates/secondary/index.js'
import { couponCenterHeaderBlock } from '../../src/coupon-center-header/index.js'
import { couponCenterListBlock } from '../../src/coupon-center-list/index.js'
import { demoBlockContext } from '../../src/define.js'

it('新提单面板保留说明、关闭与确认，标题46高、按钮42高且底部不随内容滚动', async () => {
  const leading = vi.fn(), close = vi.fn(), emit = vi.fn()
  const screen = await render(<DeviceProvider>{sheetTemplate.render({ title: '优惠券', height: 'max70', headerVariant: 'compact', leadingLabel: '优惠说明' }, {
    content: <div className="px-9">{Array.from({ length: 50 }, (_, index) => <p key={index} className="type-standard-14">优惠券内容{index}</p>)}</div>,
    footer: couponCenterFooterBlock.render({ scene: 'checkout', buttonText: '确定' }, demoBlockContext('coupon-confirm', emit)),
  }, { closeOverlay: close, handler: event => event === 'leadingPress' ? leading : undefined })}</DeviceProvider>)
  await expect.element(screen.getByRole('button', { name: '优惠说明' })).toBeVisible()
  const header = screen.container.querySelector('.ddmc-sheet-header')!
  const body = screen.container.querySelector('.ddmc-sheet-body')!
  expect(header.getBoundingClientRect().height).toBe(46)
  expect(body.getBoundingClientRect().height).toBeCloseTo(588.27, 1)
  const confirm = screen.getByRole('button', { name: '确定' }).element()
  expect(confirm.getBoundingClientRect().height).toBe(42)
  expect(screen.container.querySelector('.ddmc-sheet-content')!.contains(confirm)).toBe(false)
  expect(screen.container.querySelector('[data-ddmc-component="HomeIndicator"]')!.getBoundingClientRect().height).toBe(34)
  const scroller = screen.container.querySelector<HTMLElement>('.ddmc-sheet-content')!
  const headerY = header.getBoundingClientRect().top, buttonY = confirm.getBoundingClientRect().top
  expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
  scroller.scrollTop = scroller.scrollHeight
  expect(header.getBoundingClientRect().top).toBe(headerY)
  expect(confirm.getBoundingClientRect().top).toBe(buttonY)
  await screen.getByRole('button', { name: '优惠说明' }).click()
  expect(leading).toHaveBeenCalledOnce()
  await screen.getByRole('button', { name: '确定' }).click()
  expect(emit).toHaveBeenCalledWith('actionPress')
  await userEvent.keyboard('{Escape}')
  expect(close).toHaveBeenCalledOnce()
})

it('优惠券页固定页头和底部，列表独立滚动并展示常规与会员多张', async () => {
  const items = Array.from({ length: 8 }, (_, index) => ({ id: String(index), faceValue: '8', title: '多张券' + index, expiry: '有效期至2026-12-31', scope: '全场通用', memberBadge: index % 2 === 1, count: 6 }))
  const screen = await render(<DeviceProvider>{secondaryTemplate.render(secondaryTemplate.props.parse({ header: 'none', statusBarTheme: 'dark' }), {
    header: couponCenterHeaderBlock.render(couponCenterHeaderBlock.props.parse({ unusedCount: 48 }), demoBlockContext('header')),
    content: couponCenterListBlock.render(couponCenterListBlock.props.parse({ items }), demoBlockContext('list')),
    footer: couponCenterFooterBlock.render(couponCenterFooterBlock.props.parse({ buttonText: '领更多福利' }), demoBlockContext('footer')),
  }, {})}</DeviceProvider>)
  const header = screen.container.querySelector('[data-part="secondary-fixed-header"]')!
  const footer = screen.container.querySelector('[data-part="secondary-fixed-footer"]')!
  const scroller = screen.container.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  expect(scroller.contains(header)).toBe(false)
  expect(scroller.contains(footer)).toBe(false)
  expect(screen.container.querySelectorAll('[data-part="coupon-stack"]')).toHaveLength(8)
  const top = header.getBoundingClientRect().top, bottom = footer.getBoundingClientRect().bottom
  scroller.scrollTop = scroller.scrollHeight
  expect(scroller.scrollTop).toBeGreaterThan(0)
  expect(header.getBoundingClientRect().top).toBe(top)
  expect(footer.getBoundingClientRect().bottom).toBe(bottom)
  const cards = screen.container.querySelectorAll('[data-part="coupon-stack"]')
  expect(cards[cards.length - 1]!.getBoundingClientRect().bottom).toBeLessThanOrEqual(scroller.getBoundingClientRect().bottom)
})
it('提单渐变导航开启吸顶后保持位置，底部按钮不随内容滚动', async () => {
  const screen = await render(<DeviceProvider>{secondaryTemplate.render(secondaryTemplate.props.parse({ header: 'immersive', headerBackdrop: true, pinHeader: true, title: '确认订单' }), {
    content: <>{Array.from({ length: 100 }, (_, index) => <p key={index} className="type-standard-14">订单内容{index}</p>)}</>,
    footer: couponCenterFooterBlock.render(couponCenterFooterBlock.props.parse({ buttonText: '确认' }), demoBlockContext('footer')),
  }, {})}</DeviceProvider>)
  const header = screen.container.querySelector('[data-part="secondary-backdrop-navigation"]')!
  const scroller = screen.container.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  const before = header.getBoundingClientRect().top
  scroller.scrollTop = 300
  expect(header.getBoundingClientRect().top).toBe(before)
  expect(getComputedStyle(header).position).toBe('sticky')
})
