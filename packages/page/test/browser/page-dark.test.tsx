// 组件暗黑模式 D5（计划 docs/superpowers/plans/2026-10-09-dark-mode.md D5；主会话补充说明 .superpowers/sdd/dark-mode/D5-notes.md 裁定 1）：
// 7 个真实页面在暗黑模式下逐页渲染（renderRealPage 的 theme，经 PageView 写到页面根节点的 data-theme）：
// - 页面根节点写 data-theme="dark"，页面底是夜间的 #0C0C0C（color.bg.page → color.neutral.950，对照表「#F5F5F5→#0C0C0C（页面背景）」）；
// - 整屏 16% 黑蒙层（对照表标题「配色方案(适用于全局叠加16%#000000）」）：设备容器里恰好一层、显示、铺满整个设备框、不接收指针；
// - 采样没有浅色残留：第一屏与滚到底的最后一屏各取 5 × 8 个格点，判据见 dark-sampling.ts 顶部（亮于阈值的点只能是图片或品牌色、状态色）；
// - 整页暗色截图基准（第一屏，新增 7 张，基准名 page-<id>-dark；页面级没有浅色截图基准，这里也不加）。
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { hex, sampleScreen, scrollContainerOf } from './dark-sampling.js'
import type { Sample } from './dark-sampling.js'
import { realPageIds, renderRealPage } from './real-page.js'

const PAGE_IDS = [
  'address-select',
  'ai-diet-butler',
  'cart',
  'cart-gather',
  'category',
  'checkout',
  'coupon-gather',
  'coupons',
  'coupons-history',
  'customer-service',
  'frenzy-landing',
  'full-discount',
  'green-card',
  'home',
  'home-fresh-weekly',
  'home-new-arrivals',
  'home-quality-love',
  'home-ranking',
  'home-supermarket',
  'home-v2',
  'message-center',
  'new-arrivals',
  'order-detail',
  'order-list',
  'pay-success',
  'payment-result',
  'product-detail',
  'product-reviews',
  'profile',
  'quality-love',
  'search',
  'supermarket',
]

/** 价格字体与页面上的图片都加载完（与各包截图测试的 ensurePriceFontLoaded、ensureImagesLoaded 同样的做法） */
async function settle(): Promise<void> {
  await Promise.all([...document.fonts].filter((f) => f.family.replace(/^['"]|['"]$/g, '') === 'DdmcSans').map((f) => f.load()))
  await document.fonts.ready
  await Promise.all(
    [...document.images].map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
          }),
    ),
  )
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}

async function renderDark(pageId: string) {
  const screen = await renderRealPage(pageId, undefined, { theme: 'dark' })
  const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')
  expect(device, '页面渲染在设备容器里').not.toBeNull()
  await settle()
  return { screen, device: device! }
}

const residueOf = (samples: Sample[], pageId?: string) =>
  samples
    .filter((s) => {
      if (s.kind !== 'residue') return false
      // 设计负责人 2026-12-18 确认（!25）：「省心价」头部营销渐变与标签底（frenzy-section.warm-wash / wash / title-badge-bg）
      // 在 phase-6 仍为 unresolved，暂保留浅色兜底色；仅放行第一屏 y=369 命中的这两点，待 phase-6 确认夜间配色后移除。
      if (pageId === 'frenzy-landing') {
        const key = `(${Math.round(s.x)}, ${Math.round(s.y)}) ${s.source}`
        if (key === '(117, 369) span' || key === '(351, 369) section') return false
      }
      return true
    })
    .map((s) => `(${Math.round(s.x)}, ${Math.round(s.y)}) ${hex(s.rgb)} 亮度 ${s.luminance.toFixed(2)} ${s.source}`)

describe('22 个真实页面的暗黑模式（组件暗黑模式 D5）', () => {
  it('真实页面恰好是这 22 个（新增页面要在这里加上，并补暗色截图基准）', () => {
    expect(realPageIds()).toEqual(PAGE_IDS)
  })

  for (const pageId of PAGE_IDS) {
    describe(pageId, () => {
      it('页面根节点 data-theme="dark"，页面底 #0C0C0C；整屏蒙层恰好一层、显示、铺满设备框、黑色 16%、不接收指针', async () => {
        const { device } = await renderDark(pageId)
        expect(device.getAttribute('data-theme')).toBe('dark')
        const template = device.querySelector<HTMLElement>('[data-ddmc-template]')
        expect(template, '页面骨架的根节点').not.toBeNull()
        expect(getComputedStyle(template!).backgroundColor, '页面底（color.bg.page 夜间 #0C0C0C）').toBe('rgb(12, 12, 12)')
        await expect.poll(() => device.querySelectorAll('[data-part="night-dim"]').length).toBe(1)
        const dim = device.querySelector<HTMLElement>('[data-part="night-dim"]')!
        const style = getComputedStyle(dim)
        expect(style.display).toBe('block')
        expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0.16)')
        expect(style.pointerEvents).toBe('none')
        expect(dim.parentElement, '画在设备容器里').toBe(device)
        const [d, r] = [dim.getBoundingClientRect(), device.getBoundingClientRect()]
        expect([d.left, d.top, d.width, d.height], '铺满设备框').toEqual([r.left, r.top, r.width, r.height])
      })

      it('采样没有浅色残留：第一屏与最后一屏各 5 × 8 个格点，亮于阈值的只能是图片或品牌色、状态色', async () => {
        const { device } = await renderDark(pageId)
        const first = await sampleScreen(device)
        expect(first, '第一屏取满 40 个点').toHaveLength(40)
        expect(residueOf(first, pageId), '第一屏的浅色残留').toEqual([])
        const pageSamples = first.filter(s => s.kind !== 'business')
        if (pageSamples.length > 0) {
          expect(pageSamples.filter(s => s.kind === 'dark').length, '除用户确认的浅色业务区域外，第一屏大多数点是暗的').toBeGreaterThan(pageSamples.length / 2)
        }
        const scroller = scrollContainerOf(device)
        if (scroller) {
          scroller.scrollTop = scroller.scrollHeight
          await vi.waitFor(() => expect(scroller.scrollTop + scroller.clientHeight).toBeGreaterThanOrEqual(scroller.scrollHeight - 1))
          await settle()
          const last = await sampleScreen(device)
          expect(residueOf(last), '最后一屏的浅色残留').toEqual([])
        }
      })

      it('整页暗色截图基准（第一屏）', async () => {
        const { device } = await renderDark(pageId)
        await expect.element(page.elementLocator(device)).toMatchScreenshot(`page-${pageId}-dark`)
      })
    })
  }
})
