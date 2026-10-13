// 浅色底色层次与导航灰度对齐 HeroUI（跟进计划 F1，设计负责人 2026-09-30 的决定 D1、D2，分隔线深浅 T7，导航项悬停浅底）。
// 关键表面的计算颜色，浅色、深色各一组：
// - 浅色：页面底是浅灰 #F5F5F5，当前目录项与顶部搜索框是白色，悬停项比当前项深一档（#E6E6E6），代码块、表头、小标签等「内凹」的一档也是它；
//   未选中的导航文字是 #737373；分隔线仍是 #E6E6E6。
// - 深色不动：页面底、当前项、搜索框、内凹的一档都与原来一致；只有导航文字改成与 HeroUI 一致（#737373）、悬停补了一层极淡的底。
// 修复轮 1（设计负责人看过深色外壳之后的决定与评审 I1、I2）：深色抽屉改成页面底（加 1px 右边框）、展开的设计变量详情面板是白色卡片、预览区在深色下是
// 深色舞台（组件在里面的设备框里保留自己的浅色画布）。
// 预期值直接写成计算出来的颜色：这些数字就是设计负责人拍板的结果，改了要有人知道。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'

interface Expected {
  /** 页面底（body、顶部栏） */
  page: string
  /** 卡片、弹窗、搜索框：比页面底高一档 */
  raised: string
  /** 「内凹」的一档：代码块、表头、链接小标签、按键框 */
  inset: string
  /** 左侧目录当前项的底色 */
  selected: string
  /** 左侧目录项悬停时的底色 */
  hover: string
  /** 未选中的导航文字（左侧目录项、栏目标签、本页目录项） */
  navText: string
  /** 正文色（当前项、悬停项的文字） */
  fg: string
  /** 顶部栏底边分隔线 */
  divider: string
  /** 抽屉的底色（与页面底同色） */
  drawer: string
  /** 预览舞台：组件示例、缩略图框的底色（深色下不再是一大块白色） */
  previewStage: string
  /** 设备框的画布（docs.color.preview-canvas）：组件暗黑模式 D5 起跟着主题变，两个主题下都与预览舞台同色（浅色白色、深色 #1A1A1A）。
   * 设计负责人 2026-10-13 要求去掉深色画布的黑色底，取代 D5 评审裁定的页面底 #0C0C0C；原来组件只有浅色，两个主题下都是白色 */
  canvas: string
}

const EXPECTED: Record<'light' | 'dark', Expected> = {
  light: {
    page: 'rgb(245, 245, 245)',
    raised: 'rgb(255, 255, 255)',
    inset: 'rgb(230, 230, 230)',
    selected: 'rgb(255, 255, 255)',
    hover: 'rgb(230, 230, 230)',
    navText: 'rgb(115, 115, 115)',
    fg: 'rgb(26, 26, 26)',
    divider: 'rgb(230, 230, 230)',
    drawer: 'rgb(245, 245, 245)',
    previewStage: 'rgb(255, 255, 255)',
    canvas: 'rgb(255, 255, 255)',
  },
  dark: {
    page: 'rgb(0, 0, 0)',
    raised: 'rgb(26, 26, 26)',
    inset: 'rgba(255, 255, 255, 0.1)',
    selected: 'rgba(255, 255, 255, 0.1)',
    hover: 'rgba(255, 255, 255, 0.02)',
    navText: 'rgb(115, 115, 115)',
    fg: 'rgb(255, 255, 255)',
    divider: 'rgba(255, 255, 255, 0.1)',
    drawer: 'rgb(0, 0, 0)',
    previewStage: 'rgb(26, 26, 26)',
    // 组件暗黑模式 D5 改：原来是 'rgb(255, 255, 255)'（深色舞台里的浅色画布），D5 去掉了「深色舞台 + 浅色设备画布」，画布跟着主题；
    // D5 评审裁定取页面底 'rgb(12, 12, 12)'，设计负责人 2026-10-13 要求去掉这块黑色底，改成与舞台同色
    canvas: 'rgb(26, 26, 26)',
  },
}

/** 不看预览的用例用它：示例预览的 iframe 不挂载，免得每个用例都去加载整个预览应用 */
function withoutPreviewFrames() {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
}

/** 打开某个页面，并把外壳固定成浅色或深色（点切换控件，不依赖跑测试的机器当前是什么配色） */
async function renderIn(path: string, theme: 'light' | 'dark') {
  const screen = await render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  await screen.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
  expect(document.documentElement.dataset.theme).toBe(theme)
  return screen
}

const style = (element: Element) => getComputedStyle(element)

type Rgb = [number, number, number]
/** 计算样式里的 rgb() 转成 [r, g, b]；别的写法（半透明、lab() 等）直接报错，免得算出 NaN 还通过 */
const parseRgb = (css: string): Rgb => {
  const match = css.match(/^rgb\((.+)\)$/)
  if (!match) throw new Error(`认不出的颜色写法（只认不透明的 rgb()）：${css}`)
  const [r, g, b] = match[1]!.split(/[\s,/]+/).filter(Boolean).map(Number)
  return [r!, g!, b!]
}
const luminance = ([r, g, b]: Rgb) => {
  const linear = (v: number) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}
const contrast = (a: Rgb, b: Rgb) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}
const first = <T extends Element>(selector: string): T => {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`页面上没有 ${selector}`)
  return element
}

/** 「rgb(…) 0px -1px 0px 0px inset」里的颜色部分：顶部栏的分隔线是内嵌阴影画的 */
const shadowColor = (boxShadow: string) => boxShadow.match(/rgba?\([^)]*\)/)?.[0]

beforeEach(async () => {
  await page.viewport(1280, 960)
  withoutPreviewFrames()
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await userEvent.unhover(document.body)
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    // 存储不可用时无事可做
  }
  delete document.documentElement.dataset.theme
  // 当前选择存在模块级的内存单例里，同一个文件的用例之间会一直保留，必须清掉
  resetThemeStoreForTests()
  await page.viewport(1280, 960)
})

describe.each(['light', 'dark'] as const)('%s 主题下的表面与导航文字（组件页 /components/Button）', (theme) => {
  const want = EXPECTED[theme]

  /** 组件页的正文（代码块、参数表）是按需加载的：等它们出现，各类表面才量得到 */
  async function renderButtonPage() {
    const screen = await renderIn('/components/Button', theme)
    await expect.poll(() => document.querySelector('.docs-code-block'), LAZY_WAIT).not.toBeNull()
    await expect.poll(() => document.querySelector('.docs-table th'), LAZY_WAIT).not.toBeNull()
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.poll(() => toc.element().querySelectorAll('a').length, LAZY_WAIT).toBeGreaterThan(2)
    return screen
  }

  it('页面底与顶部栏是页面底色', async () => {
    await renderButtonPage()
    expect(style(document.body).backgroundColor, 'body').toBe(want.page)
    expect(style(first('.docs-header')).backgroundColor, '顶部栏').toBe(want.page)
  })

  it('顶部栏底边的分隔线在页面底上看得见（T7：分隔线仍用边框色，不另设更浅的一档）', async () => {
    await renderButtonPage()
    const header = style(first('.docs-header'))
    expect(shadowColor(header.boxShadow), '分隔线颜色').toBe(want.divider)
    expect(shadowColor(header.boxShadow), '分隔线与页面底不同色，否则画了也看不见').not.toBe(want.page)
    expect(style(first('.docs-example-preview')).borderTopColor, '示例卡片的边框同色').toBe(want.divider)
  })

  it('左侧目录当前项的底色是当前项色，文字是正文色', async () => {
    await renderButtonPage()
    const current = first('nav[aria-label="组件目录"] a[aria-current="page"]')
    expect(style(current).backgroundColor).toBe(want.selected)
    expect(style(current).color).toBe(want.fg)
  })

  it('顶部搜索框是 surface 那一档，里面的按键框比它深一档、看得出来', async () => {
    await renderButtonPage()
    const trigger = first('.docs-search-trigger')
    expect(style(trigger).backgroundColor).toBe(want.raised)
    expect(style(first('.docs-search-trigger .docs-kbd')).backgroundColor).toBe(want.inset)
    expect(style(first('.docs-search-trigger .docs-kbd')).backgroundColor, '按键框与搜索框底色不同').not.toBe(style(trigger).backgroundColor)
  })

  it('未选中的导航文字（左侧目录项、栏目标签、本页目录项）都是同一个灰', async () => {
    await renderButtonPage()
    const targets = {
      左侧目录项: first('nav[aria-label="组件目录"] a:not([aria-current])'),
      栏目标签: first('nav[aria-label="栏目"] a:not([aria-current])'),
      本页目录项: first('nav[aria-label="本页目录"] a:not([aria-current])'),
    }
    for (const [name, element] of Object.entries(targets)) expect(style(element).color, name).toBe(want.navText)
  })

  it('左侧目录项悬停：底色变成悬停浅底、文字变成正文色，与当前项的底色分得开；当前项自己悬停不变', async () => {
    await renderButtonPage()
    const idle = first<HTMLElement>('nav[aria-label="组件目录"] a:not([aria-current])')
    const current = first<HTMLElement>('nav[aria-label="组件目录"] a[aria-current="page"]')
    expect(style(idle).backgroundColor, '平时没有底色').toBe('rgba(0, 0, 0, 0)')

    await userEvent.hover(idle)
    await expect.poll(() => style(idle).backgroundColor, { message: '悬停时的底色' }).toBe(want.hover)
    expect(style(idle).color, '悬停时文字变成正文色').toBe(want.fg)
    expect(style(idle).backgroundColor, '悬停底色与当前项底色不同').not.toBe(style(current).backgroundColor)

    await userEvent.hover(current)
    await expect.poll(() => style(idle).backgroundColor, { message: '移开以后恢复' }).toBe('rgba(0, 0, 0, 0)')
    expect(style(current).backgroundColor, '当前项悬停时还是当前项的底色，不换成悬停浅底').toBe(want.selected)
  })

  // 设计负责人 2026-10-09 的要求：设备框去掉描边（原来是 1px 边框，边框色与分隔线同色、浅色画布只画到内边距为止）。四条边都没有边框；
  // 浅色下画布与舞台同色、没有边界。组件暗黑模式 D5 起画布跟着主题（D5 评审裁定深色取页面底 #0C0C0C，比舞台 #1A1A1A 暗一档），设计负责人 2026-10-13
  // 要求去掉深色画布的黑色底，现在两个主题下画布都与舞台同色、看不出设备框的边界；用例名原来是「……设备框是组件自己的浅色画布……」
  it('示例预览区（舞台）是预览舞台色，里面的设备框是与舞台同色的画布，没有描边', async () => {
    await renderButtonPage()
    const stage = first('.docs-example-preview')
    expect(style(stage).backgroundColor, '舞台：深色下不再是一大块白色').toBe(want.previewStage)
    const device = first('.docs-preview-device')
    expect(style(device).backgroundColor, '设备框的画布（docs.color.preview-canvas）').toBe(want.canvas)
    expect(style(device).backgroundColor, '设备框的画布与舞台同色（设计负责人 2026-10-13）').toBe(style(stage).backgroundColor)
    const s = style(device)
    expect([s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth], '设备框四条边都没有边框').toEqual(['0px', '0px', '0px', '0px'])
  })

  it('代码块、参数表的表头、链接小标签、复制为 Markdown 按钮都是「内凹」的一档', async () => {
    await renderButtonPage()
    expect(style(first('.docs-code-block')).backgroundColor, '代码块').toBe(want.inset)
    expect(style(first('.docs-table th')).backgroundColor, '表头').toBe(want.inset)
    expect(style(first('.docs-link-chip')).backgroundColor, '链接小标签').toBe(want.inset)
    expect(style(first('.docs-pill-button')).backgroundColor, '复制为 Markdown 按钮').toBe(want.inset)
  })
})

// 未选中的导航文字 #737373（设计负责人 2026-09-30 决定 D2，对齐 HeroUI）落在页面底上的对比度。它低于 14 号文字要求的 4.5:1
// （页面灰 4.35:1、白 4.74:1、深色黑底 4.43:1），设计负责人已知并接受与 HeroUI 一致；这条守的是「不比 HeroUI 同款取值更差」——
// 有人把它换成更浅的灰，或者把页面底换成更深的灰，这里会提醒。
describe('导航文字的对比度（D2：与 HeroUI 同款取值）', () => {
  it.each(['light', 'dark'] as const)('%s：左侧目录项、栏目标签、本页目录项的文字落在页面底上，对比度不低于 4.3:1', async (theme) => {
    const screen = await renderIn('/components/Button', theme)
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.poll(() => toc.element().querySelectorAll('a').length, LAZY_WAIT).toBeGreaterThan(2)
    const background = parseRgb(style(document.body).backgroundColor)
    for (const selector of ['nav[aria-label="组件目录"] a:not([aria-current])', 'nav[aria-label="栏目"] a:not([aria-current])', 'nav[aria-label="本页目录"] a:not([aria-current])']) {
      const ratio = contrast(parseRgb(style(first(selector)).color), background)
      expect(ratio, `${selector} 的对比度`).toBeGreaterThanOrEqual(4.3)
    }
  })
})

// 窄屏抽屉：与页面底同色（HeroUI 的窄屏抽屉就是页面底）。浅色下当前目录项是白色，抽屉不能也是白色；深色下原来是比页面底浅一档的 #1A1A1A，未选中的导航文字
// 落在上面只有 3.67:1，改成页面底以后与页面上一样是 4.43:1（设计负责人看过深色外壳之后的决定，评审 I1）。黑色抽屉与半透明黑的遮罩之间没有别的边界，
// 右边加一条 1px 的边框。
describe.each(['light', 'dark'] as const)('%s 主题下的窄屏抽屉', (theme) => {
  const want = EXPECTED[theme]

  async function openDrawer() {
    await page.viewport(900, 800)
    const screen = await renderIn('/components/Button', theme)
    await screen.getByRole('button', { name: '打开目录' }).click()
    const drawer = screen.getByRole('dialog', { name: '目录' })
    await expect.element(drawer).toBeInTheDocument()
    return { screen, dialog: drawer.element() as HTMLElement }
  }

  it('抽屉与页面底同色，右边有一条 1px 的边框（边框色同分隔线）', async () => {
    const { dialog } = await openDrawer()
    expect(style(dialog).backgroundColor, '抽屉底色').toBe(want.drawer)
    expect(style(dialog).backgroundColor, '抽屉与页面底同色').toBe(style(document.body).backgroundColor)
    expect(style(dialog.querySelector('.docs-drawer-header')!).backgroundColor, '吸顶的关闭按钮栏与抽屉同色').toBe(want.drawer)
    expect(style(dialog).borderRightWidth, '右边框宽').toBe('1px')
    expect(style(dialog).borderRightStyle).toBe('solid')
    expect(style(dialog).borderRightColor, '右边框色同分隔线').toBe(want.divider)
    expect(style(dialog).borderLeftWidth, '只有右边有边框').toBe('0px')
  })

  it('当前项的底色与抽屉底色不同，当前项看得出来；悬停项又与当前项不同', async () => {
    const { dialog } = await openDrawer()
    const current = dialog.querySelector<HTMLElement>('a[aria-current="page"]')!
    expect(style(current).backgroundColor).toBe(want.selected)
    expect(style(current).backgroundColor, '当前项的底色与抽屉底色不同').not.toBe(style(dialog).backgroundColor)

    const idle = dialog.querySelector<HTMLElement>('a:not([aria-current])')!
    await userEvent.hover(idle)
    await expect.poll(() => style(idle).backgroundColor, { message: '抽屉里悬停项的底色' }).toBe(want.hover)
    expect(style(idle).backgroundColor, '悬停底色与当前项底色不同').not.toBe(style(current).backgroundColor)
  })

  it('抽屉里未选中的导航文字对比度不低于页面上的（深色 4.43:1；原来落在 #1A1A1A 上只有 3.67:1）', async () => {
    const { dialog } = await openDrawer()
    const idle = dialog.querySelector<HTMLElement>('a:not([aria-current])')!
    const inDrawer = contrast(parseRgb(style(idle).color), parseRgb(style(dialog).backgroundColor))
    const onPage = contrast(parseRgb(style(idle).color), parseRgb(style(document.body).backgroundColor))
    expect(inDrawer, '抽屉里的对比度不低于页面上的').toBeGreaterThanOrEqual(onPage)
  })
})

// 展开的设计变量详情（评审 I2）：原来是内凹的灰（#E6E6E6），里面 11 号的弱化文字（标签、普查样例）落在上面只有 3.16:1（页面底改成浅灰之前是 3.62:1）。
// 现在是 surface 一档的卡片（白色，加 1px 边框），弱化文字回到 3.95:1，不比 D1 之前更差。
describe.each(['light', 'dark'] as const)('%s 主题下展开的设计变量详情', (theme) => {
  const want = EXPECTED[theme]

  it('详情面板是 surface 一档的卡片，带 1px 边框；里面的弱化文字对比度不低于 3.94:1（#808080 落在白底上的值，四舍五入 3.95）', async () => {
    const screen = await renderIn('/tokens/color', theme)
    const toggle = screen.getByRole('button', { name: '详情' }).first()
    await expect.element(toggle).toBeInTheDocument()
    await toggle.click()
    const cssVarLabel = () => [...document.querySelectorAll<HTMLElement>('span.docs-fg-subtle')].find((span) => span.textContent === 'CSS 变量')
    await expect.poll(cssVarLabel).toBeDefined()
    const panel = cssVarLabel()!.parentElement!.parentElement!
    expect(style(panel).backgroundColor, '详情面板').toBe(want.raised)
    expect(style(panel).borderTopWidth, '详情面板的边框').toBe('1px')
    expect(style(panel).borderTopColor).toBe(want.divider)
    const labels = [...panel.querySelectorAll<HTMLElement>('.docs-fg-subtle')]
    expect(labels.length, '前提：面板里有弱化文字').toBeGreaterThan(2)
    const background = parseRgb(style(panel).backgroundColor)
    for (const label of labels) expect(contrast(parseRgb(style(label).color), background), `「${label.textContent}」的对比度`).toBeGreaterThanOrEqual(3.94)
  })
})
