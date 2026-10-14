// 组件暗黑模式 D5（计划 docs/superpowers/plans/2026-10-09-dark-mode.md D5；主会话补充说明 .superpowers/sdd/dark-mode/D5-notes.md 裁定 2）：
// 文档站的组件示例预览、页面预览跟随站点深浅色。
// - 预览 iframe（preview.html）的根节点按外壳的选择写 data-theme：外壳选浅色、深色就照写（浅色压住系统深色），选跟随系统就不写——
//   预览自己跟随系统（tokens.css 的跟随系统块），与外壳按系统解析的结果相同；外壳切换时，已经加载的预览跟着变；
// - 去掉「深色舞台 + 浅色设备画布」：设备框的画布（docs.color.preview-canvas）跟着主题变；深色先后取过卡片底 #1F1F1F（第一轮）、页面底 #0C0C0C（D5 评审裁定），
//   设计负责人 2026-10-13 要求去掉深色画布的黑色底，现在两个主题下画布都与舞台（docs.color.preview-stage）同色，看不出设备框的边界；设计负责人 2026-10-14 决定组件画布用页面底色，舞台与画布都是组件的页面底（浅色 #F5F5F5、深色 #0C0C0C，原来深色是 #1A1A1A）；
//   预览文档里组件示例的外层（html、body、设备容器、示例的外层）不另外画页面底，组件直接落在舞台上（页面预览是整页，骨架自己画页面底，那是页面本身）；
// - 预览文档与外壳的 color-scheme 一致：两边不一致时浏览器会在 iframe 里先画一块不透明的底（深色外壳里是白色），这里用截图像素核对；
// - 预览文档的 <body> 不吃外壳的正文样式（文档站字体、docs 文字色与页面底），文字色是组件自己的主要文字色；外壳的 <body> 不受主题根节点文字色规则影响（D4 疑虑 5）；
// - 设备容器自成层叠上下文（isolation: isolate，D3 评审 Minor 6）：整屏蒙层的层级关在设备框里。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { PagesOverview } from '../../src/pages/pages/PagesOverview.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'
import { lightPreviewFrames } from './preview-frames.js'

beforeEach(async () => {
  await page.viewport(1280, 960)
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

/** 等标题为 title 的预览 iframe 里的预览应用渲染出设备容器，返回 iframe 与它的文档 */
async function loadedPreview(screen: Screen, title: string): Promise<{ frame: HTMLIFrameElement; doc: Document }> {
  const locator = screen.getByTitle(title)
  await expect.element(locator).toBeInTheDocument()
  const frame = locator.element() as HTMLIFrameElement
  await expect.poll(() => frame.contentDocument?.querySelector('[data-ddmc-device]') ?? null, LAZY_WAIT).not.toBeNull()
  return { frame, doc: frame.contentDocument! }
}

const choose = (screen: Screen, label: '浅色' | '深色' | '跟随系统') => screen.getByRole('radio', { name: label }).click()

/** 某个文档里某个 CSS 变量的取值 */
const cssVar = (doc: Document, name: string) => getComputedStyle(doc.documentElement).getPropertyValue(name).trim()

/** 一个元素上一点的真实像素（截图），坐标相对元素左上角 */
async function pixelAt(element: Element, x: number, y: number): Promise<[number, number, number]> {
  const blob = await (await fetch(`data:image/png;base64,${await page.screenshot({ element, save: false })}`)).blob()
  const bitmap = await createImageBitmap(blob)
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  const [r, g, b] = context.getImageData(x, y, 1, 1).data
  return [r!, g!, b!]
}

describe('组件示例预览跟随站点深浅色', () => {
  // 设计负责人 2026-10-13 的要求（取代 D5 评审的裁定）：设备框画布原来是 #0C0C0C（真实像素也是），在舞台上显出一块黑色圆角底，现在与舞台同为 #1A1A1A。
  // 组件示例直接落在舞台上：预览文档的 html、body、设备容器、示例的外层都不画底，iframe 左上角的真实像素就是舞台色
  it('深色：预览根节点写 data-theme="dark"、组件取夜间值、color-scheme 是 dark；设备框画布与舞台同为组件的页面底 #0C0C0C（真实像素也是，iframe 没有另画白底，示例外层不画页面底）', async () => {
    const screen = await renderAt('/components/Button')
    await choose(screen, '深色')
    const { frame, doc } = await loadedPreview(screen, '组件预览')
    expect(doc.documentElement.dataset.theme).toBe('dark')
    expect(cssVar(doc, '--color-bg-page'), '组件的页面底取夜间值').toBe('#0C0C0C')
    expect(getComputedStyle(doc.documentElement).colorScheme).toBe('dark')
    const device = frame.closest<HTMLElement>('.docs-preview-device')!
    expect(getComputedStyle(device).backgroundColor, '设备框画布').toBe('rgb(12, 12, 12)')
    expect(getComputedStyle(frame.closest('.docs-example-preview')!).backgroundColor, '舞台').toBe('rgb(12, 12, 12)')
    // 组件示例直接落在舞台上：预览文档里从 html 到示例外层都不画底（透明），不另外画页面底 #0C0C0C
    const transparent = 'rgba(0, 0, 0, 0)'
    const wrapper = doc.querySelector('[data-ddmc-device]')!.firstElementChild!
    expect(getComputedStyle(doc.documentElement).backgroundColor, '预览文档 html 不画底').toBe(transparent)
    expect(getComputedStyle(doc.body).backgroundColor, '预览文档 body 不画底').toBe(transparent)
    expect(getComputedStyle(doc.querySelector('[data-ddmc-device]')!).backgroundColor, '设备容器不画底').toBe(transparent)
    expect(getComputedStyle(wrapper).backgroundColor, '示例的外层不画底').toBe(transparent)
    // 预览内容（居中的按钮，四周留 24 的内边距）之外、iframe 之内靠左上的一点（避开设备框 12 的圆角）：看到的是设备框画布（与舞台同色），不是 iframe 自己画的不透明的底，
    // 也不是 #0C0C0C 的页面底
    expect(await pixelAt(frame, 20, 20), 'iframe 左上角附近的真实像素').toEqual([12, 12, 12])
  })

  it('浅色：预览根节点写 data-theme="light"（系统深色也压得住）、color-scheme 不是 dark；设备框画布是组件的页面底 #F5F5F5，真实像素也是', async () => {
    const screen = await renderAt('/components/Button')
    await choose(screen, '浅色')
    const { frame, doc } = await loadedPreview(screen, '组件预览')
    expect(doc.documentElement.dataset.theme).toBe('light')
    expect(cssVar(doc, '--color-bg-page')).toBe('#F5F5F5')
    expect(getComputedStyle(doc.documentElement).colorScheme).not.toBe('dark')
    expect(getComputedStyle(frame.closest('.docs-preview-device')!).backgroundColor).toBe('rgb(245, 245, 245)')
    expect(await pixelAt(frame, 20, 20)).toEqual([245, 245, 245])
  })

  it('跟随系统：预览根节点不写 data-theme（由 tokens.css 的跟随系统块决定），color-scheme 是 light dark，与外壳按系统解析的结果一致', async () => {
    const screen = await renderAt('/components/Button')
    // 先离开默认的「跟随系统」再选回来：确认是点击生效，不是初始状态
    await choose(screen, '深色')
    await choose(screen, '跟随系统')
    expect(document.documentElement.dataset.themeMode).toBe('system')
    const { doc } = await loadedPreview(screen, '组件预览')
    expect(doc.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(getComputedStyle(doc.documentElement).colorScheme).toBe('light dark')
    // 跑测试的无头浏览器是系统浅色：外壳解析成浅色，预览跟随系统也是浅色
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(cssVar(doc, '--color-bg-page')).toBe('#F5F5F5')
  })

  it('外壳切换时，已经加载的预览跟着变：浅色 → 深色 → 跟随系统 → 浅色', async () => {
    const screen = await renderAt('/components/Button')
    await choose(screen, '浅色')
    const { doc } = await loadedPreview(screen, '组件预览')
    expect(doc.documentElement.dataset.theme).toBe('light')
    await choose(screen, '深色')
    await expect.poll(() => doc.documentElement.dataset.theme).toBe('dark')
    expect(cssVar(doc, '--color-bg-page')).toBe('#0C0C0C')
    await choose(screen, '跟随系统')
    await expect.poll(() => doc.documentElement.hasAttribute('data-theme')).toBe(false)
    await choose(screen, '浅色')
    await expect.poll(() => doc.documentElement.dataset.theme).toBe('light')
  })

  it('预览文档的 body 不吃外壳的正文样式：底色透明、字体不是文档站正文、文字色是组件的主要文字色；外壳自己的 body 仍是 docs 正文色（主题根节点的文字色规则不影响外壳）', async () => {
    const screen = await renderAt('/components/Button')
    await choose(screen, '深色')
    const { doc } = await loadedPreview(screen, '组件预览')
    const body = getComputedStyle(doc.body)
    expect(body.backgroundColor, '预览 body 透明').toBe('rgba(0, 0, 0, 0)')
    expect(body.color, '预览 body 的文字色：组件的主要文字色（夜间 #F9F9F9）').toBe('rgb(249, 249, 249)')
    const shellBody = getComputedStyle(document.body)
    expect(body.fontFamily, '预览 body 不是文档站正文字体').not.toBe(shellBody.fontFamily)
    // 外壳 body：docs 正文色（深色是白色），不是组件的主要文字色
    const probe = document.createElement('div')
    probe.style.color = 'var(--docs-color-fg)'
    document.body.append(probe)
    expect(shellBody.color, '外壳 body 的文字色是 docs.color.fg').toBe(getComputedStyle(probe).color)
    probe.remove()
    expect(shellBody.color).not.toBe('rgb(249, 249, 249)')
  })
})

describe('页面预览跟随站点深浅色', () => {
  it('深色：/pages/cart 的预览根节点写 data-theme="dark"，页面底 #0C0C0C、整屏蒙层显示；设备容器自成层叠上下文（isolation: isolate），蒙层的层级关在设备框里', async () => {
    const screen = await renderAt('/pages/cart')
    await choose(screen, '深色')
    const { frame, doc } = await loadedPreview(screen, '页面预览')
    expect(doc.documentElement.dataset.theme).toBe('dark')
    const device = doc.querySelector<HTMLElement>('[data-ddmc-device]')!
    expect(getComputedStyle(device.querySelector('[data-ddmc-template]')!).backgroundColor).toBe('rgb(12, 12, 12)')
    await expect.poll(() => doc.querySelector('[data-part="night-dim"]') && getComputedStyle(doc.querySelector('[data-part="night-dim"]')!).display, LAZY_WAIT).toBe('block')
    expect(getComputedStyle(device).isolation).toBe('isolate')
    // 页面预览是整页：骨架自己画页面底 #0C0C0C，那是页面本身（上面的断言），保留；它外面的设备框画布去掉了黑色底，是 #1A1A1A（设计负责人 2026-10-13）。
    // 设计负责人 2026-10-14 去掉页面详情的舞台（「去掉『页面』的白色背景」）：舞台没有底色了，原来这里断言舞台是 rgb(26, 26, 26)、设备框的画布与舞台同色
    // 设计负责人 2026-10-14 决定组件画布用页面底色，画布跟着舞台改成组件的页面底 #0C0C0C（与骨架自己画的页面底同色），原来是 #1A1A1A
    expect(getComputedStyle(frame.closest('.docs-preview-device')!).backgroundColor, '设备框的画布').toBe('rgb(12, 12, 12)')
    expect(getComputedStyle(frame.closest('.docs-page-frame')!).backgroundColor, '舞台没有底色').toBe('rgba(0, 0, 0, 0)')
  })

  it('浅色：页面底 #F5F5F5、蒙层不显示、设备容器不另建层叠上下文', async () => {
    const screen = await renderAt('/pages/cart')
    await choose(screen, '浅色')
    const { doc } = await loadedPreview(screen, '页面预览')
    expect(doc.documentElement.dataset.theme).toBe('light')
    expect(getComputedStyle(doc.querySelector('[data-ddmc-template]')!).backgroundColor).toBe('rgb(245, 245, 245)')
    await expect.poll(() => doc.querySelector('[data-part="night-dim"]') && getComputedStyle(doc.querySelector('[data-part="night-dim"]')!).display, LAZY_WAIT).toBe('none')
    // 浅色下没有蒙层，设备容器不另建层叠上下文（加了会改变浅色渲染，见 styles/theme.css）
    expect(getComputedStyle(doc.querySelector('[data-ddmc-device]')!).isolation).toBe('auto')
  })

  // 设计负责人 2026-10-13：深色下画布与舞台同色（原来是 #0C0C0C），用例名原来是「……预览没挂载时露出的画布跟着主题（浅色白、深色 #0C0C0C）」
  // 设计负责人 2026-10-14 去掉页面缩略区的底色（「去掉『页面』的白色背景」）：缩略区没有舞台了，原来这里还断言缩略图框是舞台色 rgb(26, 26, 26)，
  // 用例名原来是「……画布跟着主题，与舞台同色（浅色白、深色 #1A1A1A）」
  it('页面总览的缩略图：预览没挂载时露出的画布跟着主题（组件的页面底：浅色 #F5F5F5、深色 #0C0C0C），缩略区本身没有底色', async () => {
    lightPreviewFrames()
    document.documentElement.dataset.theme = 'light'
    const screen = await render(
      <MemoryRouter>
        <PagesOverview />
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await expect.poll(() => document.querySelector('.docs-page-thumb-frame'), LAZY_WAIT).not.toBeNull()
    const frame = document.querySelector<HTMLElement>('.docs-page-thumb-frame')!
    expect(getComputedStyle(frame).backgroundColor).toBe('rgb(245, 245, 245)')
    document.documentElement.dataset.theme = 'dark'
    expect(getComputedStyle(frame).backgroundColor).toBe('rgb(12, 12, 12)')
    // 设计负责人 2026-10-13 起 iframe 在手机外壳的屏幕里，不再是缩略图框的直接子节点：原来取 frame.parentElement，现在按类名找缩略图框
    expect(getComputedStyle(frame.closest('.docs-page-thumb')!).backgroundColor, '缩略区没有底色').toBe('rgba(0, 0, 0, 0)')
  })
})

// 组件暗黑模式整体评审 I1（.superpowers/sdd/dark-mode/final-review.md）：预览 iframe 在外壳 <html> 上登记的 MutationObserver 原来从不断开。
// 父文档的节点一直持有这次登记，回调属于 iframe 自己的 JS 环境，于是 iframe 被移除后它的 window、文档、React 树都回收不掉（进 10 个组件页
// 文档数从 1 涨到 42、堆涨到 136 MB）。改成预览文档 pagehide（iframe 被移除、页面离开）时断开，从往返缓存恢复（pageshow 且 persisted）时重新接上。
// 测试里没法强制垃圾回收，也看不到登记本身；Chromium 对已脱离的文档也不再执行这个回调，所以「脱离的文档有没有被改写」看不出泄漏
// （先试过，修之前同样通过）。这里改为直接看预览自己的观察者有没有被断开：在预览 window 的 MutationObserver 原型上盯 disconnect。
describe('预览离开时断开对外壳的监听（整体评审 I1）', () => {
  it('预览 iframe 被移除时，预览盯外壳用的观察者被断开（移除会在预览里触发 pagehide）', async () => {
    const screen = await renderAt('/components/Button')
    await choose(screen, '深色')
    const { frame } = await loadedPreview(screen, '组件预览')
    const win = frame.contentWindow as Window & typeof globalThis
    const disconnect = vi.spyOn(win.MutationObserver.prototype, 'disconnect')
    let pagehide = 0
    win.addEventListener('pagehide', () => pagehide++)
    await screen.unmount()
    expect(document.querySelector('iframe'), '前提：预览 iframe 已经移除').toBeNull()
    expect(pagehide, '前提：移除 iframe 时预览里触发了 pagehide').toBe(1)
    expect(disconnect, '预览盯外壳的观察者在 pagehide 时断开').toHaveBeenCalledTimes(1)
  })

  it('pagehide 之后不再跟着外壳变；从往返缓存恢复（pageshow persisted）后重新跟上', async () => {
    const screen = await renderAt('/components/Button')
    await choose(screen, '深色')
    const { frame, doc } = await loadedPreview(screen, '组件预览')
    const win = frame.contentWindow as Window & typeof globalThis
    // 对照：没离开时跟着变
    await choose(screen, '浅色')
    await expect.poll(() => doc.documentElement.dataset.theme).toBe('light')

    win.dispatchEvent(new win.PageTransitionEvent('pagehide', { persisted: true }))
    await choose(screen, '深色')
    expect(document.documentElement.dataset.theme).toBe('dark')
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    expect(doc.documentElement.dataset.theme, 'pagehide 之后已断开').toBe('light')

    win.dispatchEvent(new win.PageTransitionEvent('pageshow', { persisted: true }))
    expect(doc.documentElement.dataset.theme, '恢复时按外壳当前的选择写一次').toBe('dark')
    await choose(screen, '浅色')
    await expect.poll(() => doc.documentElement.dataset.theme, { message: '恢复后重新跟着外壳变' }).toBe('light')
  })
})
