// 组件暗黑模式 D3（主会话补充说明 .superpowers/sdd/dark-mode/D3-notes.md 裁定 1、2、6）：页面渲染器的主题入口。
// - PageView 接受可选的 theme（'light' | 'dark'），写到页面根节点（DeviceProvider 的设备容器）的 data-theme；不传就不写，跟随系统或宿主。
//   页面配置（page.json）不加主题字段。
// - 整屏 16% 黑蒙层由页面骨架统一加：页面骨架与打开的半屏面板骨架都请求，设备容器里只有一层，盖在半屏面板与它的遮罩之上
//   （夜间稿 Figma 2102:33254：全局遮罩 2102:33468 在底部弹框 2102:33453 与遮罩 2102:33452 之上），不挡点击。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { PageView } from '../../src/PageView.js'
import { pageConfigSchema } from '../../src/schema.js'
import type { Issue } from '../../src/validate.js'
import { realContent, realPageRaw, realRegistry } from './real-page.js'

const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

async function renderPage(pageId: string, opts: { theme?: 'light' | 'dark'; state?: string } = {}) {
  await page.viewport(DEVICE.width, DEVICE.height)
  const issues: Issue[] = []
  const config = pageConfigSchema.parse(realPageRaw(pageId))
  const screen = await render(<PageView config={config} registry={realRegistry} content={realContent} state={opts.state} theme={opts.theme} onIssue={(i) => issues.push(i)} />)
  expect(issues).toEqual([])
  const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
  return { screen, device }
}
const nightDims = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('[data-part="night-dim"]')]

/**
 * 某一点上从上到下的全部元素（按实际绘制顺序，document.elementsFromPoint）。蒙层本身不接收指针，elementFromPoint 永远跳过它，
 * 拿来证明「谁画在上面」是空的（D3 评审 Minor 1）——这里临时让这一层接收指针、取完再还原。
 */
function stackAt(layer: HTMLElement, x: number, y: number): Element[] {
  const before = layer.style.pointerEvents
  layer.style.pointerEvents = 'auto'
  try {
    return document.elementsFromPoint(x, y)
  } finally {
    layer.style.pointerEvents = before
  }
}
/** 在 stack 里，layer 画在 target（或它的子孙）之上 */
function expectAbove(stack: Element[], layer: Element, target: Element, label: string) {
  const layerAt = stack.indexOf(layer)
  const targetAt = stack.findIndex((e) => e === target || target.contains(e))
  expect(layerAt, `${label}：这一点上没有这一层`).toBeGreaterThanOrEqual(0)
  expect(targetAt, `${label}：这一点上没有目标元素`).toBeGreaterThanOrEqual(0)
  expect(layerAt, `${label}：这一层应画在目标之上`).toBeLessThan(targetAt)
}

describe('PageView 的 theme（组件暗黑模式 D3）', () => {
  it('theme="dark"：页面根节点（设备容器）写 data-theme="dark"，页面底是夜间的 #0C0C0C；整屏蒙层一层、显示、黑色 16%', async () => {
    const { device } = await renderPage('cart', { theme: 'dark' })
    expect(device.getAttribute('data-theme')).toBe('dark')
    expect(getComputedStyle(device.querySelector('[data-ddmc-template="primary"]')!).backgroundColor).toBe('rgb(12, 12, 12)')
    await expect.poll(() => nightDims(device).length).toBe(1)
    const dim = nightDims(device)[0]!
    expect(dim.parentElement).toBe(device)
    expect(getComputedStyle(dim).display).toBe('block')
    expect(getComputedStyle(dim).backgroundColor).toBe('rgba(0, 0, 0, 0.16)')
  })

  it('不传 theme：不写 data-theme（跟随系统或宿主）；测试浏览器是系统浅色，蒙层不渲染', async () => {
    const { device } = await renderPage('cart')
    expect(device.hasAttribute('data-theme')).toBe(false)
    await expect.poll(() => nightDims(device).length).toBe(1)
    expect(getComputedStyle(nightDims(device)[0]!).display).toBe('none')
  })

  it('theme="light"：写 data-theme="light"（压住系统深色），蒙层不渲染', async () => {
    const { device } = await renderPage('home', { theme: 'light' })
    expect(device.getAttribute('data-theme')).toBe('light')
    await expect.poll(() => nightDims(device).length).toBe(1)
    expect(getComputedStyle(nightDims(device)[0]!).display).toBe('none')
  })

  it('打开半屏面板（商详「查看优惠券」）：设备容器里仍只有一层蒙层，盖在面板与它的遮罩之上；面板关闭按钮点得到，关掉后蒙层还在', async () => {
    const { device } = await renderPage('product-detail', { theme: 'dark', state: 'viewCoupons' })
    const close = await vi.waitFor(
      () => {
        const el = device.querySelector<HTMLElement>('.ddmc-sheet-close')
        if (!el) throw new Error('半屏面板还没渲染出来')
        return el
      },
      { timeout: 5000 },
    )
    expect(nightDims(device)).toHaveLength(1)
    const dim = nightDims(device)[0]!
    const dimZ = Number(getComputedStyle(dim).zIndex)
    for (const sel of ['.ddmc-sheet', '.ddmc-sheet .adm-mask', '.ddmc-sheet-body']) expect(dimZ, sel).toBeGreaterThan(Number(getComputedStyle(device.querySelector(sel)!).zIndex))
    // 实际绘制顺序（D3 评审 Minor 1：z-index 数字在不同的层叠上下文里没有可比性）：关闭按钮、面板正文、面板上方的遮罩都在蒙层下面
    const r = close.getBoundingClientRect()
    const body = device.querySelector<HTMLElement>('.ddmc-sheet-body')!
    const b = body.getBoundingClientRect()
    const d = device.getBoundingClientRect()
    expectAbove(stackAt(dim, r.left + r.width / 2, r.top + r.height / 2), dim, close, '关闭按钮')
    expectAbove(stackAt(dim, b.left + b.width / 2, b.top + b.height / 2), dim, body, '面板正文')
    expectAbove(stackAt(dim, d.left + d.width / 2, d.top + 1), dim, device.querySelector('.ddmc-sheet .adm-mask')!, '面板上方的遮罩')
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    expect(hit === close || close.contains(hit)).toBe(true)
    await page.elementLocator(close).click()
    await expect.poll(() => device.querySelector('.ddmc-sheet-body')?.getBoundingClientRect().height ?? 0).toBe(0)
    expect(nightDims(device)).toHaveLength(1)
  })
})
