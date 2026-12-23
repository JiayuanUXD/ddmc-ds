import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { homeModalCardBlock } from '../../src/home-modal-card/index.js'
import { homeModalCardDef } from '../../src/home-modal-card/home-modal-card.contract.js'
import { demoBlockContext } from '../../src/define.js'

it('券包独立滚动且使用事件携带所点击的券 ID，未绑定时不产生按钮', async () => {
  const variant = homeModalCardDef.variants!.find(item => item.name === 'coupon-one')!
  const initial = homeModalCardBlock.props.parse(variant.props)
  const props = { ...initial, coupons: Array.from({ length: 12 }, (_, i) => ({ ...initial.coupons[i % 4]!, id: 'coupon-' + i })) }
  const emit = vi.fn()
  const view = await render(homeModalCardBlock.render(props, demoBlockContext('coupon-scroll', emit)))
  const region = view.getByRole('region', { name: '可使用的优惠券' }).element() as HTMLElement
  expect(region.clientHeight).toBe(372)
  expect(region.scrollHeight).toBeGreaterThan(region.clientHeight)
  await view.getByRole('button', { name: '去使用' }).first().click()
  expect(emit).toHaveBeenCalledWith('usePress', { couponId: 'coupon-0' })
  region.scrollTop = region.scrollHeight
  expect(region.scrollTop).toBeGreaterThan(0)
  await view.unmount()
  const staticView = await render(homeModalCardBlock.render(initial, { id: 'static', emit, handler: () => undefined }))
  expect(staticView.container.querySelectorAll('button')).toHaveLength(0)
})

it('配置会场入口触发独立事件，皮肤只高亮第一张券', async () => {
  const custom = homeModalCardDef.variants!.find(item => item.name === 'coupon-one')!
  const emit = vi.fn()
  const view = await render(homeModalCardBlock.render(homeModalCardBlock.props.parse({ ...custom.props, venueText: '进主会场一起选购' }), demoBlockContext('custom', emit)))
  await view.getByRole('button', { name: '进主会场一起选购' }).click()
  expect(emit).toHaveBeenCalledWith('venuePress')
  await view.unmount()
  const skinTwo = homeModalCardDef.variants!.find(item => item.name === 'coupon-two')!
  const skin = await render(homeModalCardBlock.render(homeModalCardBlock.props.parse(skinTwo.props), demoBlockContext('skin')))
  expect(skin.container.querySelectorAll('[data-highlighted]')).toHaveLength(1)
  const image = skin.container.querySelector('img')!
  await expect.poll(() => image.complete && image.naturalWidth > 0).toBe(true)
})

it('会员标签参与标题首行排版，续行回到标题左边缘', async () => {
  const variant = homeModalCardDef.variants!.find(item => item.name === 'coupon-one')!
  const view = await render(homeModalCardBlock.render(homeModalCardBlock.props.parse(variant.props), demoBlockContext('inline-member')))
  const title = view.container.querySelector('[data-part="coupon-title"] img')!.parentElement!
  const badge = title.querySelector('img')!
  const text = [...title.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.includes('8元'))!
  const first = document.createRange()
  first.setStart(text, 0); first.setEnd(text, 1)
  const last = document.createRange()
  last.setStart(text, text.textContent!.length - 1); last.setEnd(text, text.textContent!.length)
  expect(first.getBoundingClientRect().left).toBeGreaterThan(badge.getBoundingClientRect().right)
  expect(last.getBoundingClientRect().top).toBeGreaterThan(first.getBoundingClientRect().top)
  const lines = document.createRange()
  lines.selectNodeContents(title)
  const continuation = [...lines.getClientRects()].filter(rect => rect.top > first.getBoundingClientRect().top && rect.width > 0)
  expect(Math.min(...continuation.map(rect => rect.left))).toBeCloseTo(title.getBoundingClientRect().left, 0)
})
