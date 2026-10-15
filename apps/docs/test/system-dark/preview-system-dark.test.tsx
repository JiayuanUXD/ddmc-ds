// 组件暗黑模式 D5 评审 Minor 6：系统深色下的「跟随系统」。"browser" project 跑在系统浅色里，跟随系统只核对了浅色那一半；
// 这里的浏览器上下文是系统深色（vitest.config.ts 的 "system-dark" project，Playwright 的 colorScheme: 'dark'）：
// - 外壳选「跟随系统」：外壳 <html data-theme="dark">；预览根节点不写 data-theme，靠 tokens.css 的跟随系统块变深，color-scheme 是 light dark（解析成深色，
//   与外壳一致），iframe 里没有先画一块白底（真实像素是设备画布，与舞台同为组件的页面底 #0C0C0C——设计负责人 2026-10-13 去掉深色画布的黑色底，2026-10-14 舞台改成页面底，原来是 #0C0C0C）；
//   页面预览的整屏蒙层显示、设备容器 isolation: isolate；
// - 外壳选「浅色」：压得住系统深色——预览写 data-theme="light"，组件取浅色值，画布像素是组件的页面底 #F5F5F5，蒙层不显示、不另建层叠上下文。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from '../browser/lazy-wait.js'

beforeEach(async () => {
  await page.viewport(1280, 960)
})

afterEach(() => {
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.themeMode
  resetThemeStoreForTests()
})

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

type Screen = Awaited<ReturnType<typeof renderAt>>

async function loadedPreview(screen: Screen, title: string): Promise<{ frame: HTMLIFrameElement; doc: Document }> {
  const locator = screen.getByTitle(title)
  await expect.element(locator).toBeInTheDocument()
  const frame = locator.element() as HTMLIFrameElement
  await expect.poll(() => frame.contentDocument?.querySelector('[data-ddmc-device]') ?? null, LAZY_WAIT).not.toBeNull()
  return { frame, doc: frame.contentDocument! }
}

const cssVar = (doc: Document, name: string) => getComputedStyle(doc.documentElement).getPropertyValue(name).trim()

async function pixelAt(element: Element, x: number, y: number): Promise<[number, number, number]> {
  const blob = await (await fetch(`data:image/png;base64,${await page.screenshot({ element, save: false })}`)).blob()
  const bitmap = await createImageBitmap(blob)
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  const [r, g, b] = context.getImageData(x, y, 1, 1).data
  return [r!, g!, b!]
}

describe('系统深色下的「跟随系统」', () => {
  it('前提：这个 project 的浏览器是系统深色', () => {
    expect(window.matchMedia('(prefers-color-scheme: dark)').matches).toBe(true)
  })

  it('组件预览：外壳解析成深色；预览不写 data-theme、组件取夜间值、color-scheme 是 light dark；iframe 没有先画白底（像素是设备画布，与舞台同为 #1A1A1A）', async () => {
    const screen = await renderAt('/components/Button')
    await screen.getByRole('radio', { name: '浅色' }).click()
    await screen.getByRole('radio', { name: '跟随系统' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.dataset.themeMode).toBe('system')
    const { frame, doc } = await loadedPreview(screen, '组件预览')
    await expect.poll(() => doc.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(cssVar(doc, '--color-bg-page'), '跟随系统块让组件取夜间值').toBe('#0C0C0C')
    expect(getComputedStyle(doc.documentElement).colorScheme).toBe('light dark')
    expect(await pixelAt(frame, 20, 20), 'iframe 左上角附近的真实像素（设备画布与舞台同为组件的页面底，设计负责人 2026-10-13、2026-10-14）').toEqual([12, 12, 12])
  })

  it('页面预览（/pages/cart）：页面底 #0C0C0C、整屏蒙层显示、设备容器 isolation: isolate', async () => {
    const screen = await renderAt('/pages/cart')
    await screen.getByRole('radio', { name: '跟随系统' }).click()
    const { doc } = await loadedPreview(screen, '页面预览')
    expect(doc.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(getComputedStyle(doc.querySelector('[data-ddmc-template]')!).backgroundColor).toBe('rgb(12, 12, 12)')
    await expect.poll(() => doc.querySelector('[data-part="night-dim"]') && getComputedStyle(doc.querySelector('[data-part="night-dim"]')!).display, LAZY_WAIT).toBe('block')
    expect(getComputedStyle(doc.querySelector('[data-ddmc-device]')!).isolation).toBe('isolate')
  })

  it('外壳选「浅色」压得住系统深色：预览写 data-theme="light"、组件取浅色值、画布像素是页面底 #F5F5F5；页面预览蒙层不显示、不另建层叠上下文', async () => {
    const screen = await renderAt('/components/Button')
    await screen.getByRole('radio', { name: '浅色' }).click()
    const { frame, doc } = await loadedPreview(screen, '组件预览')
    expect(doc.documentElement.dataset.theme).toBe('light')
    expect(cssVar(doc, '--color-bg-page')).toBe('#F5F5F5')
    expect(await pixelAt(frame, 20, 20), '画布像素：组件的页面底 #F5F5F5（设计负责人 2026-10-14 决定组件画布用页面底色）').toEqual([245, 245, 245])
    await screen.unmount()

    const pageScreen = await renderAt('/pages/cart')
    const preview = await loadedPreview(pageScreen, '页面预览')
    expect(preview.doc.documentElement.dataset.theme).toBe('light')
    await expect.poll(() => preview.doc.querySelector('[data-part="night-dim"]') && getComputedStyle(preview.doc.querySelector('[data-part="night-dim"]')!).display, LAZY_WAIT).toBe('none')
    expect(getComputedStyle(preview.doc.querySelector('[data-ddmc-device]')!).isolation).toBe('auto')
  })
})
