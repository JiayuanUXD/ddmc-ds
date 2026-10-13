// 组件暗黑模式 D3（docs/superpowers/plans/2026-10-09-dark-mode.md；主会话补充说明 .superpowers/sdd/dark-mode/D3-notes.md 裁定 2–4、6）：
// 页面骨架与楼层在暗黑模式下的运行时表现——
// - 整屏 16% 黑蒙层：一级页、二级页、半屏面板骨架都请求，DeviceProvider 里只画一层（设备容器的直接子节点，盖在半屏面板之上）；
//   骨架示例单独渲染（没有 DeviceProvider）时就地画在骨架根节点里。浅色下不渲染；
// - 背景图 60% 黑：一级页头图、二级页渐变页头、分类页头部渐变、「我的」页顶栏光晕、会员卡底图与「免配送费」子卡底图；
//   内容图片（banner、广告位、商品主图）不叠（色板对比 7768:8360「商品图片蒙层」夜间 0%，首页夜间帧 banner 上的蒙层 1119:32134 是 0%）；
// - 骨架里的状态栏与横条跟着页面主题变。
// 暗黑模式用外层 <div data-theme="dark"> 显式指定（跟随系统的层叠在 packages/ui 的 dark-runtime.test.tsx 里用 iframe 测）。
import { values } from '@ddmc-ds/tokens'
import { DeviceProvider } from '@ddmc-ds/ui'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { demoBlockContext, demos, templates } from '../../src/index.js'

// 参考机型（layout.screen）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

// 1×1 的 PNG：只用来让 <img> 有一个能加载的地址
const HERO_SRC =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

type Theme = 'light' | 'dark'
const demo = (contract: string, name: string) => {
  const d = demos[contract]?.find((x) => x.name === name)
  if (!d) throw new Error(`没有示例 ${contract}/${name}`)
  return d
}
async function renderIn(theme: Theme, node: ReactNode) {
  await page.viewport(DEVICE.width, DEVICE.height)
  return render(<div data-theme={theme} style={{ lineHeight: 0 }}>{node}</div>)
}
const nightDims = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('[data-part="night-dim"]')]
const imageDims = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('[data-part="image-dim"]')]
const DIM_60 = 'linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6))'
const DIM_0 = 'linear-gradient(rgba(0, 0, 0, 0), rgba(0, 0, 0, 0))'
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`

/**
 * 某一点上从上到下的全部元素（按实际绘制顺序，document.elementsFromPoint）。压暗层、蒙层本身不接收指针，elementFromPoint 永远跳过它们，
 * 拿来证明「谁画在上面」是空的（D3 评审 Minor 1）——这里临时让这一层接收指针、取完再还原。
 */
function stackAt(layers: HTMLElement | HTMLElement[], x: number, y: number): Element[] {
  const list = Array.isArray(layers) ? layers : [layers]
  const before = list.map((l) => l.style.pointerEvents)
  for (const l of list) l.style.pointerEvents = 'auto'
  try {
    return document.elementsFromPoint(x, y)
  } finally {
    list.forEach((l, i) => (l.style.pointerEvents = before[i]!))
  }
}
/** 在 stack 里，upper 画在 lower（或它们的子孙）之上；两者都必须在这一点上 */
function expectAbove(stack: Element[], upper: Element, lower: Element, label: string) {
  const at = (el: Element) => stack.findIndex((e) => e === el || el.contains(e))
  expect(at(upper), `${label}：这一点上没有上层元素`).toBeGreaterThanOrEqual(0)
  expect(at(lower), `${label}：这一点上没有下层元素`).toBeGreaterThanOrEqual(0)
  expect(at(upper), `${label}：上下顺序不对`).toBeLessThan(at(lower))
}
const center = (el: Element) => {
  const r = el.getBoundingClientRect()
  return [r.left + r.width / 2, r.top + r.height / 2] as const
}

describe('整屏 16% 黑蒙层：页面骨架', () => {
  for (const [contract, name, key] of [['PrimaryTemplate', 'home', 'primary'], ['PrimaryTemplate', 'category', 'primary'], ['SecondaryTemplate', 'default', 'secondary'], ['SecondaryTemplate', 'immersive-backdrop', 'secondary']] as const) {
    it(`${contract}/${name} 单独渲染（没有 DeviceProvider）：骨架根节点里就地一层，铺满整屏（状态栏到横条），黑色 16%、在最上层`, async () => {
      const screen = await renderIn('dark', demo(contract, name).render())
      const root = screen.container.querySelector<HTMLElement>(`[data-ddmc-template="${key}"]`)!
      const dims = nightDims(screen.container)
      expect(dims).toHaveLength(1)
      expect(dims[0]!.parentElement).toBe(root)
      const style = getComputedStyle(dims[0]!)
      expect(style.display).toBe('block')
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0.16)')
      expect(style.zIndex).toBe(String(values.z.nightDim))
      const r = dims[0]!.getBoundingClientRect()
      const t = root.getBoundingClientRect()
      expect([r.left, r.top, r.width, r.height]).toEqual([t.left, t.top, t.width, t.height])
    })

    it(`${contract}/${name} 浅色：蒙层不渲染`, async () => {
      const screen = await renderIn('light', demo(contract, name).render())
      const dims = nightDims(screen.container)
      expect(dims).toHaveLength(1)
      expect(getComputedStyle(dims[0]!).display).toBe('none')
    })
  }

  it('放在 DeviceProvider 里（页面渲染器的做法）：骨架根节点里不画，设备容器统一画一层', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<DeviceProvider theme="dark">{demo('PrimaryTemplate', 'cart').render()}</DeviceProvider>)
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
    await expect.poll(() => nightDims(device).length).toBe(1)
    expect(nightDims(device)[0]!.parentElement).toBe(device)
    expect(nightDims(device.querySelector('[data-ddmc-template="primary"]')!)).toHaveLength(0)
  })

  it('半屏面板骨架（示例自带 DeviceProvider）：设备容器里一层，盖在面板与它的遮罩之上；面板里的关闭按钮照样点得到', async () => {
    const screen = await renderIn('dark', demo('SheetTemplate', 'default').render())
    const device = screen.container.querySelector<HTMLElement>('[data-ddmc-device]')!
    await expect.poll(() => nightDims(device).length).toBe(1)
    const dim = nightDims(device)[0]!
    const dimZ = Number(getComputedStyle(dim).zIndex)
    const close = await vi.waitFor(() => {
      const el = document.querySelector<HTMLElement>('.ddmc-sheet-close')
      if (!el) throw new Error('面板还没渲染出来')
      return el
    })
    for (const sel of ['.ddmc-sheet', '.ddmc-sheet .adm-mask', '.ddmc-sheet-body']) expect(dimZ, sel).toBeGreaterThan(Number(getComputedStyle(document.querySelector(sel)!).zIndex))
    // 实际绘制顺序（D3 评审 Minor 1：z-index 数字在不同的层叠上下文里没有可比性）：关闭按钮、面板正文、面板上方的遮罩都在蒙层下面
    const body = document.querySelector<HTMLElement>('.ddmc-sheet-body')!
    const d = device.getBoundingClientRect()
    expectAbove(stackAt(dim, ...center(close)), dim, close, '关闭按钮')
    expectAbove(stackAt(dim, ...center(body)), dim, body, '面板正文')
    expectAbove(stackAt(dim, d.left + d.width / 2, d.top + 1), dim, document.querySelector('.ddmc-sheet .adm-mask')!, '面板上方的遮罩')
    const r = close.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    expect(hit === close || close.contains(hit)).toBe(true)
  })

  it('一级页骨架里的按钮（底部导航）不被蒙层挡住：elementFromPoint 命中 tab', async () => {
    const screen = await renderIn('dark', demo('PrimaryTemplate', 'category').render())
    expect(nightDims(screen.container)).toHaveLength(1)
    const tab = screen.container.querySelector<HTMLElement>('[role="tab"]')!
    const r = tab.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    expect(hit === tab || tab.contains(hit)).toBe(true)
  })
})

describe('背景图 60% 黑', () => {
  async function primaryWithHero(theme: Theme) {
    const props = templates.primary!.props.parse({ activeTab: 'home', header: 'none', heroImage: HERO_SRC })
    const screen = await renderIn(theme, templates.primary!.render(props, { content: <div style={{ height: DEVICE.height }} /> }, demoBlockContext('primary-hero-dark')))
    const img = [...screen.container.querySelectorAll('img')].find((i) => i.getAttribute('src') === HERO_SRC)!
    return { screen, hero: img.parentElement! }
  }

  it('一级页头图：头图层里叠一层（在头图与原有黑色渐变遮罩之上），与头图同大小；暗黑模式黑色 60%，浅色不渲染', async () => {
    const dark = await primaryWithHero('dark')
    const dims = imageDims(dark.hero)
    expect(dims).toHaveLength(1)
    expect(dims[0]!.parentElement).toBe(dark.hero)
    expect(dark.hero.lastElementChild).toBe(dims[0])
    expect(getComputedStyle(dims[0]!).display).toBe('block')
    expect(getComputedStyle(dims[0]!).backgroundColor).toBe('rgba(0, 0, 0, 0.6)')
    const r = dims[0]!.getBoundingClientRect()
    const h = dark.hero.getBoundingClientRect()
    expect([r.width, r.height]).toEqual([h.width, h.height])
    await dark.screen.unmount()
    const light = await primaryWithHero('light')
    expect(getComputedStyle(imageDims(light.hero)[0]!).display).toBe('none')
  })

  it('二级页渐变页头（提单页）：背景最上面多一层压暗——暗黑模式 60% 黑，浅色全透明', async () => {
    for (const [theme, layer] of [['dark', DIM_60], ['light', DIM_0]] as const) {
      const screen = await renderIn(theme, demo('SecondaryTemplate', 'immersive-backdrop').render())
      const backdrop = screen.container.querySelector<HTMLElement>('[data-part="header-backdrop"]')!
      expect(getComputedStyle(backdrop).backgroundImage.startsWith(`${layer}, linear-gradient(`), theme).toBe(true)
      await screen.unmount()
    }
  })

  it('分类页头部的渐变背景：暗黑模式 60% 黑，浅色全透明', async () => {
    for (const [theme, layer] of [['dark', DIM_60], ['light', DIM_0]] as const) {
      const screen = await renderIn(theme, demo('CategoryHeader', 'default').render())
      const root = screen.container.querySelector<HTMLElement>('[data-ddmc-block="CategoryHeader"] > div')!
      expect(getComputedStyle(root).backgroundImage.startsWith(`${layer}, linear-gradient(`), theme).toBe(true)
      await screen.unmount()
    }
  })

  it('「我的」页顶栏光晕：暗黑模式 60% 黑；会员卡底图与「免配送费」子卡底图各叠一层（在底图之上、文字之下）', async () => {
    const screen = await renderIn('dark', demo('ProfileHeader', 'default').render())
    const block = screen.container.querySelector<HTMLElement>('[data-ddmc-block="ProfileHeader"]')!
    const glow = block.querySelector<HTMLElement>(':scope > div > div[aria-hidden="true"]')!
    expect(getComputedStyle(glow).backgroundImage.startsWith(`${DIM_60}, radial-gradient(`)).toBe(true)
    const dims = imageDims(block)
    expect(dims).toHaveLength(2)
    for (const d of dims) {
      expect(getComputedStyle(d).display).toBe('block')
      expect(getComputedStyle(d).backgroundColor).toBe('rgba(0, 0, 0, 0.6)')
      const img = d.previousElementSibling as HTMLImageElement
      expect(img.tagName, '压暗层紧跟在底图后面').toBe('IMG')
      const a = d.getBoundingClientRect()
      const b = img.getBoundingClientRect()
      expect([a.left, a.top, a.width, a.height]).toEqual([b.left, b.top, b.width, b.height])
    }
    // 会员卡上的文字（状态文案）不在压暗层下面：命中点是文字所在的元素
    const status = block.querySelector<HTMLElement>('.truncate')!
    const r = status.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    expect(hit === status || status.contains(hit)).toBe(true)
    // 上面这条在压暗层不接收指针时永远成立（D3 评审 Minor 1）；实际绘制顺序：让会员卡的压暗层临时接收指针，文字在它之上、底图在它之下
    const cardDim = dims.find((d) => d.className.includes('rounded-card'))!
    const cardImg = cardDim.previousElementSibling as HTMLElement
    const stack = stackAt([cardDim, cardImg], ...center(status))
    expectAbove(stack, status, cardDim, '会员卡文字与压暗层')
    expectAbove(stack, cardDim, cardImg, '压暗层与会员卡底图')
  })

  it('内容图片不叠：首页 banner、广告位、商品主图的楼层里没有压暗层，背景也不加压暗', async () => {
    for (const [contract, name] of [['HomeBanner', 'default'], ['AdSlot', 'default'], ['ProductGallery', 'default']] as const) {
      const screen = await renderIn('dark', demo(contract, name).render())
      const block = screen.container.querySelector<HTMLElement>(`[data-ddmc-block="${contract}"]`)!
      expect(block, contract).toBeTruthy()
      expect(imageDims(block), contract).toHaveLength(0)
      for (const el of block.querySelectorAll<HTMLElement>('*')) expect(getComputedStyle(el).backgroundImage, contract).not.toContain('rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)')
      await screen.unmount()
    }
  })
})

describe('骨架里的状态栏与横条跟着页面主题', () => {
  const timeColor = (root: ParentNode) => getComputedStyle(root.querySelector('[data-ddmc-component="StatusBar"] span')!).color
  const barColor = (root: ParentNode) => getComputedStyle(root.querySelector('[data-ddmc-component="HomeIndicator"] > div')!).backgroundColor

  it('一级页标准页头（状态栏深色字）：暗黑模式变浅色字 #F9F9F9；底部导航里的横条是白条', async () => {
    const screen = await renderIn('dark', demo('PrimaryTemplate', 'cart').render())
    expect(timeColor(screen.container)).toBe(rgb('#F9F9F9'))
    expect(barColor(screen.container)).toBe(rgb('#FFFFFF'))
  })

  it('二级页（横条不传 mode）：暗黑模式白条，浅色黑条；沉浸式页头的白色状态栏两种模式都是白色', async () => {
    for (const [theme, bar] of [['dark', '#FFFFFF'], ['light', '#000000']] as const) {
      const screen = await renderIn(theme, demo('SecondaryTemplate', 'immersive').render())
      expect(barColor(screen.container), theme).toBe(rgb(bar))
      expect(timeColor(screen.container), theme).toBe(rgb('#FFFFFF'))
      await screen.unmount()
    }
  })
})
