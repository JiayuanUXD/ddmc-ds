// 手机外壳接入文档站（设计负责人 2026-10-13：「设备框画布是否可以只在 app 页面上显示，也许可以增加用户的真实感，而在组件上显示设备框好像没有意义吧」）。
// 范围：页面详情 /pages/:id 的大预览、页面总览 /pages 的卡片缩略图都加同一个手机外壳（@ddmc-ds/ui/device-shell 的 DeviceShell，iPhone 刘海屏真机外观）；
// 组件页的示例预览（含骨架这类整屏示例）不加。外壳本身的渲染（各部分、尺寸、颜色）在 packages/ui/test/browser/device-shell.test.tsx。
// - 页面详情：外壳包着预览 iframe，屏幕里的 iframe 仍是参考机型 390×844（layout.screen），外壳在舞台里居中；屏幕圆角裁住页面（屏幕四角的真实像素是机身的黑色）；
//   刘海盖住页面状态栏自己画的灵动岛、不挡时间与电池；深浅两主题机身都是黑色。高度超出视口时整页滚动（与原来一样，不缩放）。
// - 页面总览：缩放的整页预览外面是同比例缩放的外壳（外壳与页面一起缩放），外壳整个落在缩略图框以内（不裁切），各卡片一样高。
import { values } from '@ddmc-ds/tokens'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allPageNav } from '../../src/data/pages.js'
import { PagePreview } from '../../src/pages/pages/PagePreview.js'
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
const intersects = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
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

/** iframe 里一个元素在外壳文档里的位置：iframe 没有边框，内容左上角就是 iframe 的左上角 */
function rectInHost(frame: HTMLIFrameElement, element: Element): DOMRect {
  const f = rectOf(frame)
  const r = rectOf(element)
  return new DOMRect(f.left + r.left, f.top + r.top, r.width, r.height)
}

describe('页面详情 /pages/:id：大预览外面是手机外壳', () => {
  describe.each([
    ['light', '浅色', 'rgb(255, 255, 255)'],
    ['dark', '深色', 'rgb(26, 26, 26)'],
  ] as const)('%s 主题', (theme, label, stageColor) => {
    it('外壳包着预览 iframe，iframe 仍是参考机型 390×844；外壳在舞台里居中、外面是舞台；机身与刘海是黑色', async () => {
      const screen = await renderAt('/pages/cart')
      await choose(screen, label)
      const locator = screen.getByTitle('页面预览')
      await expect.element(locator).toBeInTheDocument()
      const frame = locator.element() as HTMLIFrameElement
      const shell = frame.closest<HTMLElement>('[data-ddmc-device-shell]')
      expect(shell, '页面预览外面有手机外壳').not.toBeNull()
      for (const name of ['body', 'screen', 'notch']) expect(part(shell!, name), name).not.toBeNull()
      expect([...shell!.querySelectorAll<HTMLElement>('[data-part="button"]')].map((b) => b.dataset.button)).toEqual(['silent', 'volume-up', 'volume-down', 'power'])

      expect([frame.clientWidth, frame.clientHeight], '屏幕里的页面没有缩小').toEqual([DEVICE.width, DEVICE.height])
      const screenRect = rectOf(part(shell!, 'screen'))
      expect([screenRect.width, screenRect.height], '屏幕就是参考机型的大小').toEqual([DEVICE.width, DEVICE.height])

      const stage = shell!.closest<HTMLElement>('.docs-page-frame')!
      expect(getComputedStyle(stage).backgroundColor, '外壳外面是舞台').toBe(stageColor)
      const stageBox = rectOf(stage)
      const shellBox = rectOf(shell!)
      expect(shellBox.left - stageBox.left, '外壳在舞台里居中').toBeCloseTo(stageBox.right - shellBox.right, 0)
      expect(getComputedStyle(part(shell!, 'body')).backgroundColor, `${theme}：机身是黑色`).toBe('rgb(0, 0, 0)')
      expect(getComputedStyle(part(shell!, 'notch')).backgroundColor, `${theme}：刘海是黑色`).toBe('rgb(0, 0, 0)')
    })

    // 真实像素：只渲染页面详情（不套外壳的顶部栏——它吸顶，截图时会盖在外壳上面），页面底下垫一段空白让外壳能整个滚进视口（外壳 886 高，视口 960）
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

  it('刘海盖住页面状态栏自己画的灵动岛，不挡时间与信号、电池（真实页面）', async () => {
    const screen = await renderAt('/pages/cart')
    await choose(screen, '浅色')
    const locator = screen.getByTitle('页面预览')
    await expect.element(locator).toBeInTheDocument()
    const frame = locator.element() as HTMLIFrameElement
    await expect.poll(() => frame.contentDocument?.querySelector('[data-ddmc-component="StatusBar"]') ?? null, LAZY_WAIT).not.toBeNull()
    const statusBar = frame.contentDocument!.querySelector('[data-ddmc-component="StatusBar"]')!
    const notch = rectOf(part(frame.closest('[data-ddmc-device-shell]')!, 'notch'))
    const pill = rectInHost(frame, statusBar.children[1]!.firstElementChild!)
    expect(contains(notch, pill, 0), '灵动岛整块在刘海里').toBe(true)
    expect(intersects(rectInHost(frame, statusBar.querySelector('span')!), notch), '刘海不挡时间').toBe(false)
    const icons = [...statusBar.children[2]!.querySelectorAll('svg')]
    expect(icons).toHaveLength(3)
    for (const icon of icons) expect(intersects(rectInHost(frame, icon), notch), '刘海不挡信号、Wi-Fi、电池').toBe(false)
  })
})

describe('页面总览 /pages：卡片缩略图外面是同比例缩放的手机外壳', () => {
  const cards = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]

  it('每张卡片都有外壳；外壳与页面一起缩放（缩放比相同），外壳整个落在缩略图框以内、不裁切，各卡片一样高', async () => {
    lightPreviewFrames()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const all = cards()
    expect(all.length).toBe(allPageNav.length)
    for (const card of all) expect(card.querySelector('.docs-page-thumb [data-ddmc-device-shell]'), card.getAttribute('href')!).not.toBeNull()

    const first = all[0]!
    await expect.poll(() => first.querySelector('iframe'), LAZY_WAIT).not.toBeNull()
    const thumb = first.querySelector<HTMLElement>('.docs-page-thumb')!
    const shell = thumb.querySelector<HTMLElement>('[data-ddmc-device-shell]')!
    const frame = first.querySelector('iframe')!
    const shellScale = rectOf(shell).width / shell.offsetWidth
    expect(shellScale, '外壳缩小了').toBeLessThan(1)
    expect(rectOf(shell).height / shell.offsetHeight, '横竖同一个缩放比').toBeCloseTo(shellScale, 3)
    expect(rectOf(frame).width / DEVICE.width, '页面与外壳同比例缩放').toBeCloseTo(shellScale, 3)
    expect(rectOf(frame).height / DEVICE.height).toBeCloseTo(shellScale, 3)
    expect(contains(rectOf(part(shell, 'screen')), rectOf(frame)), '页面在外壳的屏幕里').toBe(true)

    const style = getComputedStyle(thumb)
    const content = new DOMRect(
      rectOf(thumb).left + thumb.clientLeft + px(style.paddingLeft),
      rectOf(thumb).top + thumb.clientTop + px(style.paddingTop),
      thumb.clientWidth - px(style.paddingLeft) - px(style.paddingRight),
      thumb.clientHeight - px(style.paddingTop) - px(style.paddingBottom),
    )
    expect(contains(content, rectOf(shell)), '外壳整个在缩略图框的内容区里（不裁切，侧键也在里面）').toBe(true)
    expect(rectOf(shell).width, '外壳撑满缩略图框的内容宽度').toBeCloseTo(content.width, 0)
    const heights = new Set(all.map((card) => Math.round(rectOf(card.querySelector('.docs-page-thumb')!).height)))
    expect(heights.size, '各卡片的缩略图一样高').toBe(1)
  })

  // 评审 M5：缩放（transform）+ 圆角裁切（overflow: hidden）+ iframe 是最容易渲染出问题的一处，与页面详情、导出一样用真实像素核对屏幕圆角裁切。
  // 预览改指到 about:blank，屏幕里露出的是画布（浅色白）；取样点同页面详情（屏幕角沿对角线往里，在圆角以外、黑边以内），按缩放比换算
  it('缩放后的屏幕圆角照样裁切：屏幕四角的真实像素是机身的黑色，屏幕中间是画布', async () => {
    lightPreviewFrames()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await choose(screen, '浅色')
    const first = cards()[0]!
    await expect.poll(() => first.querySelector('iframe'), LAZY_WAIT).not.toBeNull()
    const thumb = first.querySelector<HTMLElement>('.docs-page-thumb')!
    const shell = thumb.querySelector<HTMLElement>('[data-ddmc-device-shell]')!
    const scale = rectOf(shell).width / shell.offsetWidth
    const pixel = await pixelsOf(thumb)
    const base = rectOf(thumb)
    const s = rectOf(part(shell, 'screen'))
    const left = s.left - base.left
    const top = s.top - base.top
    const k = cornerInset() * scale
    for (const [x, y] of [
      [left + k, top + k],
      [left + s.width - 1 - k, top + k],
      [left + k, top + s.height - 1 - k],
      [left + s.width - 1 - k, top + s.height - 1 - k],
    ]) {
      expect(pixel(x!, y!), `缩放后的屏幕角 (${x}, ${y}) 被裁掉，露出机身黑边`).toBe('rgb(0, 0, 0)')
    }
    expect(pixel(left + s.width / 2, top + s.height / 2), '屏幕中间是画布（浅色白）').toBe('rgb(255, 255, 255)')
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
