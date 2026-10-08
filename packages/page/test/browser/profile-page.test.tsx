// 接手 T9（复验收 §3 C3：「我的」页用通用图标、图不对题；计划 Task 9 Step 3）：真实「我的」页（content/pages/profile）按 ddds
// src/dev/pages/我的.tsx 还原后的接线——
//   1. 楼层顺序与 ddds 容器一致：头部（含会员栏）→ 权益栏 → 订单栏 → 广告位 → 服务栏（:179-488）；
//   2. 订单、广告、服务的图标都是 ddds 的 Figma 导出素材（$asset，content/assets/profile/…），真的解码出来了，而且按素材原尺寸显示、
//      不超出 40×40 容器：收货地址 17.5×20.5（我的.tsx:154 w/h，素材 svg 也是这个尺寸）、福利中心 png 120×120 缩到 40×40（:169）；
//   3. 页面绑定（P9）：会员卡「立即开通」打开占位浮层，订单跟踪卡跳转订单详情（order-detail），没有去向的通知铃铛不绑定、渲染成不可交互；
//   4. 状态「订单入口无角标」（ddds 我的.tsx:416 的角标条件）真的去掉了「待发货」的 5。
import { describe, expect, it } from 'vitest'
import { realContent, renderRealPage } from './real-page.js'

const BLOCK_ORDER = ['ProfileHeader', 'ProfileBenefitBar', 'ProfileOrderBelt', 'ProfileAdRow', 'ProfileServiceGrid']

function blockEl(container: Element, name: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(`[data-ddmc-block="${name}"]`)
  if (!el) throw new Error(`页面里没有 ${name}`)
  return el
}

async function decoded(img: HTMLImageElement) {
  await expect.poll(() => img.complete && img.naturalWidth > 0, { timeout: 5000 }).toBe(true)
}

describe('真实「我的」页（content/pages/profile）：按 ddds 我的.tsx 还原', () => {
  it('楼层顺序：头部 → 权益栏 → 订单栏 → 广告位 → 服务栏（ddds 我的.tsx:179-488 的容器顺序）', async () => {
    const screen = await renderRealPage('profile')
    const names = [...screen.container.querySelectorAll('[data-ddmc-block]')].map((e) => e.getAttribute('data-ddmc-block'))
    expect(names).toEqual(BLOCK_ORDER)
  })

  it('订单、广告、服务的图标全是 $asset 素材且已解码；按素材原尺寸显示、不超出 40×40（收货地址 17.5×20.5，福利中心 40×40）', async () => {
    const screen = await renderRealPage('profile')
    for (const name of ['ProfileOrderBelt', 'ProfileAdRow', 'ProfileServiceGrid']) {
      const imgs = [...blockEl(screen.container, name).querySelectorAll('img')]
      expect(imgs.length, `${name} 没有图片`).toBeGreaterThan(0)
      for (const img of imgs) await decoded(img)
    }
    // 小素材会被 Vite 内联成 data URL，所以按 $asset 解析出的地址逐个比对，而不是看路径字样
    const address = screen.getByRole('button', { name: '收货地址' }).element().querySelector('img')!
    expect(address.getAttribute('src')).toBe(realContent.assetUrl('profile/service/收货地址.svg'))
    expect(screen.getByRole('button', { name: /待支付/ }).element().querySelector('img')!.getAttribute('src')).toBe(realContent.assetUrl('profile/order/待支付.svg'))
    expect(address.getBoundingClientRect().width).toBeCloseTo(17.5, 1)
    expect(address.getBoundingClientRect().height).toBeCloseTo(20.5, 1)
    const welfare = screen.getByRole('button', { name: /福利中心/ }).element().querySelector('img')!
    expect(welfare.getAttribute('src')).toBe(realContent.assetUrl('profile/ad/福利中心.png'))
    expect([welfare.getBoundingClientRect().width, welfare.getBoundingClientRect().height]).toEqual([40, 40])
  })

  it('会员卡「立即开通」打开占位浮层「升级会员」', async () => {
    const screen = await renderRealPage('profile')
    await screen.getByRole('button', { name: '立即开通' }).click()
    await expect.poll(() => screen.container.ownerDocument.body.textContent?.includes('占位：会员升级没有设计来源')).toBe(true)
  })

  it('订单跟踪卡跳转订单详情（将跳转到 order-detail）', async () => {
    const screen = await renderRealPage('profile')
    await screen.getByRole('button', { name: /分拣中/ }).click()
    await expect.poll(() => screen.container.ownerDocument.body.textContent?.includes('将跳转到 order-detail')).toBe(true)
  })

  it('通知铃铛没有去向、页面不绑定：渲染成不可交互（没有「通知」按钮）', async () => {
    const screen = await renderRealPage('profile')
    expect(screen.getByRole('button', { name: '通知' }).elements()).toHaveLength(0)
  })

  it('状态「订单入口无角标」：「待发货」的角标 5 不再显示', async () => {
    const withBadge = await renderRealPage('profile')
    const unshipped = () => withBadge.getByRole('button', { name: /待发货/ }).element()
    expect(unshipped().querySelector('[data-ddmc-component="Badge"]')?.textContent).toBe('5')
    await withBadge.unmount()
    const noBadge = await renderRealPage('profile', 'noOrderBadge')
    expect(noBadge.getByRole('button', { name: /待发货/ }).element().querySelector('[data-ddmc-component="Badge"]')).toBeNull()
  })
})
