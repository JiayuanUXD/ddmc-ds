import { expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { vars } from '@ddmc-ds/tokens'
import { DeviceProvider } from '@ddmc-ds/ui'
import { secondaryTemplate } from '../../src/templates/secondary/index.js'
import { promoGatherHeaderBlock } from '../../src/promo-gather-header/index.js'
import { demoBlockContext } from '../../src/define.js'

it('券卡滚走后筛选吸附搜索下方，右上不可用券标签与Figma一致，返回顶部恢复', async () => {
  const header = promoGatherHeaderBlock.render(promoGatherHeaderBlock.props.parse({ categories: [], couponUnavailable: true, coupon: { amount: '2', title: '测试券', threshold: '满10元使用', expiry: '有效期至2026-12-31' }, couponProgress: '此优惠券当前不在可用时段' }), demoBlockContext('gather'))
  const screen = await render(<DeviceProvider>{secondaryTemplate.render(secondaryTemplate.props.parse({ header: 'none', statusBarDensity: 'compact' }), { header, content: <div style={{ height: 'calc(' + vars.layout.screen.height + ' * 2)' }}>商品</div> }, {})}</DeviceProvider>)
  const root = screen.container.querySelector<HTMLElement>('[data-part="gather-header"]')!
  const scroller = screen.container.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  const coupon = screen.container.querySelector<HTMLElement>('[data-part="gather-coupon"]')!
  await expect.poll(() => coupon.getBoundingClientRect().height).toBeGreaterThan(0)
  const height = coupon.getBoundingClientRect().height
  scroller.scrollTop = height
  scroller.dispatchEvent(new Event('scroll'))
  await expect.poll(() => root.dataset.collapsed).toBe('true')
  const sort = root.querySelector<HTMLElement>('[data-part="gather-sort"]')!
  const summary = root.querySelector<HTMLElement>('[data-part="gather-coupon-summary"]')!
  expect(sort.getBoundingClientRect().top - root.getBoundingClientRect().top).toBe(85)
  expect(summary.textContent?.trim()).toBe('不可用券')
  expect(summary.getBoundingClientRect().height).toBe(32)
  expect(summary.getBoundingClientRect().width).toBeGreaterThanOrEqual(62)
  expect(summary.getBoundingClientRect().width).toBeLessThan(64)
  await expect.poll(() => root.querySelector<HTMLElement>('[data-part="gather-summary-slot"]')!.getBoundingClientRect().width).toBeCloseTo(summary.getBoundingClientRect().width + 12, 1)
  expect(parseFloat(scroller.style.paddingTop)).toBe(height)
  scroller.scrollTop = 0
  scroller.dispatchEvent(new Event('scroll'))
  await expect.poll(() => root.dataset.collapsed).toBe('false')
  const slot = root.querySelector<HTMLElement>('[data-part="gather-summary-slot"]')!
  await expect.poll(() => slot.style.width).toBe('0px')
  // 显式推进已生成的退出过渡，避免并行测试的后台标签节流影响完成时机。
  slot.getAnimations().forEach(animation => animation.finish())
  expect(slot.getBoundingClientRect().width).toBe(0)
  expect(root.querySelector('[data-part="gather-summary-slot"]')!.getAttribute('aria-hidden')).toBe('true')
})

it.each([false, true])('购物车入口促销说明随滚动收起，右上标签横向推出并可返回顶部（结束=%s）', async expired => {
  const header = promoGatherHeaderBlock.render(promoGatherHeaderBlock.props.parse({ categories: [{ id: 'all', label: '全部' }], promoTag: '满赠(组合)', promotionExpired: expired }), demoBlockContext('cart-gather'))
  const screen = await render(<DeviceProvider>{secondaryTemplate.render(secondaryTemplate.props.parse({ header: 'none', statusBarDensity: 'compact' }), { header, content: <div style={{ height: 'calc(' + vars.layout.screen.height + ' * 2)' }}>商品</div> }, {})}</DeviceProvider>)
  const root = screen.container.querySelector<HTMLElement>('[data-part="gather-header"]')!
  const scroller = screen.container.querySelector<HTMLElement>('[data-part="secondary-scroll-content"]')!
  const content = root.querySelector<HTMLElement>('[data-part="gather-promotion-content"]')!
  const slot = root.querySelector<HTMLElement>('[data-part="gather-summary-slot"]')!
  expect(slot.getBoundingClientRect().width).toBe(0)
  scroller.scrollTop = content.offsetHeight
  scroller.dispatchEvent(new Event('scroll'))
  await expect.poll(() => root.dataset.collapsed).toBe('true')
  const summary = root.querySelector<HTMLElement>('[data-part="gather-promotion-summary"]')!
  expect(summary.textContent).toBe(expired ? '活动结束' : '满赠(组合)')
  await expect.poll(() => slot.getAnimations().length).toBeGreaterThan(0)
  const animation = slot.getAnimations()[0]!
  animation.pause()
  animation.currentTime = Number(animation.effect!.getComputedTiming().duration) / 2
  const width = slot.getBoundingClientRect().width
  expect(width).toBeGreaterThan(0)
  expect(width).toBeLessThan(summary.offsetWidth + 12)
  animation.finish()
  expect(root.querySelector('[data-part="gather-sort"]')!.getBoundingClientRect().top - root.getBoundingClientRect().top).toBe(117)
  await screen.getByRole('button', { name: '查看活动说明' }).click()
  await expect.poll(() => root.dataset.collapsed).toBe('false')
  await expect.poll(() => slot.style.width).toBe('0px')
  slot.getAnimations().forEach(animation => animation.finish())
  expect(slot.getBoundingClientRect().width).toBe(0)
})
