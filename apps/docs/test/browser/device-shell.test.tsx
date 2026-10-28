// 手机外壳接入文档站（设计负责人 2026-10-13：「设备框画布是否可以只在 app 页面上显示，也许可以增加用户的真实感，而在组件上显示设备框好像没有意义吧」；
// 2026-10-14：「页面的设备外壳用iPhone 16pro的，且去掉顶部的灵动岛」）。
// 范围：页面详情 /pages/:id 的大预览、页面总览 /pages 的卡片缩略图都加同一个手机外壳（@ddmc-ds/ui/device-shell 的 DeviceShell，iPhone 16 Pro 外观）；
// 组件页的示例预览（含骨架这类整屏示例）不加。外壳本身的渲染（各部分、尺寸、颜色）在 packages/ui/test/browser/device-shell.test.tsx。
// - 页面详情：外壳包着预览 iframe，屏幕里的 iframe 仍是参考机型 390×844（layout.screen），外壳在舞台里居中；屏幕圆角裁住页面（屏幕四角的真实像素是机身的黑色）；
//   外壳顶部不画东西（没有刘海）；2026-10-28 起状态栏不再画灵动岛（黑色圆角背景），外壳内外状态栏一样（预览地址仍带 shell=1，外壳上下文保留给预览链路）；深浅两主题机身都是黑色。
//   高度超出视口时整页滚动（与原来一样，不缩放）。
// - 页面总览：缩放的整页预览外面是同比例缩放的外壳（外壳与页面一起缩放），外壳整个落在缩略图框以内（不裁切），各卡片一样高；缩略图里的胶囊同样隐藏。
import { values } from '@ddmc-ds/tokens'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allPageNav } from '../../src/data/pages.js'
import { PagePreview } from '../../src/pages/pages/PagePreview.js'
import { PreviewPage } from '../../src/preview/PreviewPage.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'
import { lightPreviewFrames } from './preview-frames.js'

const DESKTOP = { width: 1280, height: 960 }
const px = (value: string) => Number.parseFloat(value)
const DEVICE = { width: px(values.layout.screen.width), height: px(values.layout.screen.height) }
/** 屏幕角上沿对角线往里多少像素取样：离屏幕圆角圆心「屏幕圆角 + 黑边一半」，落在圆角以外、机身黑边以内 */
const cornerInset = () => {
  const radius = px(values.deviceShell.screenRadius)
  return Math.round(radius - (radius + px(values.deviceShell.bezelWidth) / 2) / Math.SQRT2)
}

beforeEach(async () => {
  await page.viewport(DESKTOP.width, DESKTOP.height)
})

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.themeMode
  resetThemeStoreForTests()
})

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

type Screen = Awaited<ReturnType<typeof renderAt>>

const choose = (screen: Screen, label: '浅色' | '深色') => screen.getByRole('radio', { name: label }).click()
const part = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!
const rectOf = (element: Element) => element.getBoundingClientRect()
const contains = (outer: DOMRect, inner: DOMRect, slack = 0.5) =>
  inner.left >= outer.left - slack && inner.right <= outer.right + slack && inner.top >= outer.top - slack && inner.bottom <= outer.bottom + slack

/** 截一张元素的图（1:1），按 CSS 像素坐标（相对元素左上角）取色 */
async function pixelsOf(element: Element): Promise<(x: number, y: number) => string> {
  const base64 = await page.screenshot({ element, save: false })
  const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  return (x, y) => {
    const [r, g, b] = context.getImageData(Math.round(x), Math.round(y), 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  }
}

/** 状态栏里各部分相对状态栏左上角的位置与大小：时间文字、三个图标（iframe 里外都能用：坐标都在状态栏自己的文档里；2026-10-28 起不再有胶囊） */
function statusBarLayout(bar: Element) {
  const base = rectOf(bar)
  const box = (element: Element) => {
    const r = rectOf(element)
    return [r.left - base.left, r.top - base.top, r.width, r.height]
  }
  return { time: box(bar.querySelector('span')!), icons: [...bar.querySelectorAll('svg')].map(box) }
}

describe('页面详情 /pages/:id：大预览外面是手机外壳', () => {
  // 设计负责人 2026-10-14「去掉『页面』的白色背景，因为已经有设备框了」：舞台（.docs-page-frame）不再有底色、边框，外壳外面直接是页面底色（浅色 #F5F5F5、深色黑色）。
  // 原来这里断言外壳外面是舞台色（浅色白、深色 rgb(26, 26, 26)），用例名原来是「……外壳在舞台里居中、外面是舞台……」
  describe.each([
    ['light', '浅色', 'rgb(245, 245, 245)'],
    ['dark', '深色', 'rgb(0, 0, 0)'],
  ] as const)('%s 主题', (theme, label, pageColor) => {
    it('外壳包着预览 iframe，iframe 仍是参考机型 390×844；外壳在舞台里居中、舞台没有底色（外面直接是页面底色）；机身是黑色，没有刘海；预览地址带 shell=1', async () => {
      const screen = await renderAt('/pages/cart')
      await choose(screen, label)
      const locator = screen.getByTitle('页面预览')
      await expect.element(locator).toBeInTheDocument()
      const frame = locator.element() as HTMLIFrameElement
      const shell = frame.closest<HTMLElement>('[data-ddmc-device-shell]')
      expect(shell, '页面预览外面有手机外壳').not.toBeNull()
      for (const name of ['body', 'screen']) expect(part(shell!, name), name).not.toBeNull()
      expect(shell!.querySelector('[data-part="notch"]'), 'iPhone 16 Pro 没有刘海').toBeNull()
      expect([...shell!.querySelectorAll<HTMLElement>('[data-part="button"]')].map((b) => b.dataset.button)).toEqual(['action', 'volume-up', 'volume-down', 'power', 'camera-control'])
      expect(new URL(frame.src).searchParams.get('shell'), '预览地址告诉 iframe 里的页面：在外壳的屏幕里').toBe('1')

      expect([frame.clientWidth, frame.clientHeight], '屏幕里的页面没有缩小').toEqual([DEVICE.width, DEVICE.height])
      const screenRect = rectOf(part(shell!, 'screen'))
      expect([screenRect.width, screenRect.height], '屏幕就是参考机型的大小').toEqual([DEVICE.width, DEVICE.height])

      const stage = shell!.closest<HTMLElement>('.docs-page-frame')!
      // 评审修复（2026-10-14）：原来只断言舞台没有底色、body 是页面底色——中间哪一层画了底，外壳背后实际露出的就不是页面底色。
      // 现在从放外壳的那一层往上直到 body（不含）每一层都没有底色，外壳背后露出的才是 body 的页面底色
      const painted: string[] = []
      for (let node: HTMLElement | null = stage; node && node !== document.body; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor
        if (color !== 'rgba(0, 0, 0, 0)') painted.push(`${node.tagName.toLowerCase()}.${node.className}：${color}`)
      }
      expect(painted, '从放外壳的那一层到 body 之间没有画底的祖先').toEqual([])
      expect(getComputedStyle(document.body).backgroundColor, '外壳外面露出的是页面底色').toBe(pageColor)
      const stageBox = rectOf(stage)
      const shellBox = rectOf(shell!)
      expect(shellBox.left - stageBox.left, '外壳在舞台里居中').toBeCloseTo(stageBox.right - shellBox.right, 0)
      expect(getComputedStyle(part(shell!, 'body')).backgroundColor, `${theme}：机身是黑色`).toBe('rgb(0, 0, 0)')
    })

    // 真实像素：只渲染页面详情（不套外壳的顶部栏——它吸顶，截图时会盖在外壳上面），页面底下垫一段空白让外壳能整个滚进视口（外壳 872 高，视口 960）
    it('屏幕圆角裁住页面：真实页面画出来以后，屏幕四角被裁掉、真实像素是机身的黑色，屏幕里面是页面', async () => {
      document.documentElement.dataset.theme = theme
      const screen = await render(
        <MemoryRouter initialEntries={['/pages/cart']}>
          <Routes>
            <Route path="/pages/:id" element={<PagePreview />} />
          </Routes>
        </MemoryRouter>,
      )
      const spacer = document.createElement('div')
      spacer.style.height = `${DESKTOP.height}px`
      document.body.append(spacer)
      try {
        const locator = screen.getByTitle('页面预览')
        await expect.element(locator).toBeInTheDocument()
        const frame = locator.element() as HTMLIFrameElement
        await expect.poll(() => frame.contentDocument?.querySelector('[data-ddmc-template]') ?? null, LAZY_WAIT).not.toBeNull()
        const shell = frame.closest<HTMLElement>('[data-ddmc-device-shell]')!
        shell.scrollIntoView({ block: 'start' })
        const pixel = await pixelsOf(shell)
        const shellBox = rectOf(shell)
        const screenRect = rectOf(part(shell, 'screen'))
        const left = screenRect.left - shellBox.left
        const top = screenRect.top - shellBox.top
        // 取样点：屏幕四角沿对角线往里 k 像素，在屏幕圆角以外、机身黑边以内（离圆角圆心「屏幕圆角 + 黑边一半」，与 ui 包的外壳测试同一算法）
        const k = cornerInset()
        for (const [x, y] of [
          [left + k, top + k],
          [left + screenRect.width - 1 - k, top + k],
          [left + k, top + screenRect.height - 1 - k],
          [left + screenRect.width - 1 - k, top + screenRect.height - 1 - k],
        ]) {
          expect(pixel(x!, y!), `屏幕角 (${x}, ${y}) 被裁掉，露出机身黑边`).toBe('rgb(0, 0, 0)')
        }
        const radius = px(values.deviceShell.screenRadius)
        expect(pixel(left + radius, top + screenRect.height / 2), '屏幕左侧中部是页面，不是机身').not.toBe('rgb(0, 0, 0)')
      } finally {
        spacer.remove()
      }
    })
  })

  // 外壳在父文档、页面在 iframe 里：2026-10-28 起状态栏不再画灵动岛，外壳内外都没有胶囊；
  // 状态栏按设计稿 390 宽，时间与三个图标相对状态栏的位置与大小，iframe 里和外壳外一样。
  it('真实页面的状态栏没有灵动岛胶囊，外壳内外布局一致（iframe 里仍是 390 宽、三个设计稿图标）', async () => {
    const screen = await renderAt('/pages/cart')
    await choose(screen, '浅色')
    const locator = screen.getByTitle('页面预览')
    await expect.element(locator).toBeInTheDocument()
    const frame = locator.element() as HTMLIFrameElement
    await expect.poll(() => frame.contentDocument?.querySelector('[data-ddmc-component="StatusBar"] svg') ?? null, LAZY_WAIT).not.toBeNull()
    const statusBar = frame.contentDocument!.querySelector('[data-ddmc-component="StatusBar"]')!
    expect(statusBar.querySelector('[data-part="dynamic-island"]'), '外壳里：没有胶囊').toBeNull()
    expect(statusBar.getBoundingClientRect().width, '外壳里：状态栏宽 390').toBe(Number.parseFloat(String(values.layout.screen.width)))
    const inShell = statusBarLayout(statusBar)
    expect(inShell.icons).toHaveLength(3)
    await screen.unmount()

    const plain = await render(
      <MemoryRouter initialEntries={['/?kind=page&id=cart']}>
        <PreviewPage />
      </MemoryRouter>,
    )
    await expect.poll(() => plain.container.querySelector('[data-ddmc-component="StatusBar"] svg'), LAZY_WAIT).not.toBeNull()
    const reference = plain.container.querySelector('[data-ddmc-component="StatusBar"]')!
    expect(reference.querySelector('[data-part="dynamic-island"]'), '外壳外：也没有胶囊').toBeNull()
    expect(inShell, '外壳内外布局一样').toEqual(statusBarLayout(reference))
  })
})

describe('页面总览 /pages：卡片缩略图外面是同比例缩放的手机外壳', () => {
  const cards = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]

  it('缩略图的预览地址仍带 shell=1，iframe 里真实页面的状态栏没有灵动岛胶囊（与页面详情同一个外壳、同样的处理）', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const first = cards()[0]!
    await expect.poll(() => first.querySelector('iframe'), LAZY_WAIT).not.toBeNull()
    const frame = first.querySelector('iframe')!
    expect(new URL(frame.src).searchParams.get('shell')).toBe('1')
    await expect.poll(() => frame.contentDocument?.querySelector('[data-ddmc-component="StatusBar"] svg') ?? null, LAZY_WAIT).not.toBeNull()
    const statusBar = frame.contentDocument!.querySelector('[data-ddmc-component="StatusBar"]')!
    expect(statusBar.querySelector('[data-part="dynamic-island"]')).toBeNull()
    expect(statusBar.querySelectorAll('svg')).toHaveLength(3)
  })

  it('深浅两主题缩略图里的机身都是黑色', async () => {
    lightPreviewFrames()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const body = () => part(cards()[0]!.querySelector('[data-ddmc-device-shell]')!, 'body')
    await choose(screen, '浅色')
    expect(getComputedStyle(body()).backgroundColor).toBe('rgb(0, 0, 0)')
    await choose(screen, '深色')
    expect(getComputedStyle(body()).backgroundColor).toBe('rgb(0, 0, 0)')
  })
})

describe('组件页的预览不加外壳', () => {
  it.each(['/components/Button', '/components/PrimaryTemplate'])('%s：示例预览外面没有手机外壳（整屏的骨架示例也没有）', async (path) => {
    lightPreviewFrames()
    const screen = await renderAt(path)
    await expect.element(screen.getByTitle('组件预览')).toBeInTheDocument()
    await expect.poll(() => document.querySelectorAll('[data-docs-article] iframe').length, LAZY_WAIT).toBeGreaterThan(0)
    expect(document.querySelector('[data-ddmc-device-shell]')).toBeNull()
    for (const frame of document.querySelectorAll('[data-docs-article] iframe')) expect(frame.closest('.docs-preview-device'), '组件预览仍在原来的设备框里').not.toBeNull()
  })
})
