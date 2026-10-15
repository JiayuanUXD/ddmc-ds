// 文档站图标对齐 HeroUI（跟进计划 F2、R1；设计负责人 2026-09-30 的补充要求）。
//
// 实测 heroui.com 文档站（v3.2.6，1440×900，2026-09-30）用两套第三方开源图标：外壳（fumadocs）的搜索、菜单、深浅色切换、本页目录标题
// 用 lucide（ISC），HeroUI 自己的组件与示例（复制、已复制、关闭、箭头）用 Gravity UI 图标（@gravity-ui/icons，MIT）。文档站在同一处用同一个图标，
// 尺寸照实测：顶部栏搜索 16、菜单 18、深浅色切换 14、搜索弹窗里的搜索 20、本页目录标题 16、复制 16、关闭 16；设计变量行里的复制是 12（沿用原来的尺寸，
// HeroUI 没有对应的用法，F2 评审 M7 补上断言）。
// 这里钉住三件事：图标都渲染出来（顶部栏、抽屉、代码块、头部、本页目录、搜索弹窗）、是这两个包里的那个图标、尺寸对；以及读屏不被图标打扰
// （图标一律 aria-hidden，控件的名称由 aria-label 或文字给）。
import checkSvg from '@gravity-ui/icons/svgs/check.svg?raw'
import copySvg from '@gravity-ui/icons/svgs/copy.svg?raw'
import xmarkSvg from '@gravity-ui/icons/svgs/xmark.svg?raw'
import arrowUpRightFromSquareSvg from '@gravity-ui/icons/svgs/arrow-up-right-from-square.svg?raw'
import codeSvg from '@gravity-ui/icons/svgs/code.svg?raw'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts } from '../../src/data/contracts.js'
import type { TokenEntry } from '../../src/data/tokens.js'
import { COPY_FEEDBACK_MS } from '../../src/hooks/useCopy.js'
import { CodeBlock } from '../../src/pages/components/CodeBlock.js'
import { TokenRow } from '../../src/pages/tokens/TokenRow.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { holdCopyFeedback } from './copy-feedback.js'
import { LAZY_WAIT } from './lazy-wait.js'
import { lightPreviewFrames } from './preview-frames.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  await page.viewport(1280, 960)
})

afterEach(async () => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    // 存储被打成抛异常的用例已经还原
  }
  delete document.documentElement.dataset.theme
  resetThemeStoreForTests()
  await page.viewport(1280, 960)
})

/** 图标包里 SVG 原文的路径数据（React 组件渲染的就是这一段，@gravity-ui/icons 的 svgs/*.svg 与 esm/*.js 同源） */
const pathData = (rawSvg: string) => /\sd="([^"]+)"/.exec(rawSvg)![1]!

/** 元素里的第一个 svg；没有就让用例失败，并说清是哪一个 */
function svgIn(element: Element | null, what: string): SVGSVGElement {
  const svg = element?.querySelector('svg')
  expect(svg, `${what}里应该有图标（svg）`).not.toBeNull()
  return svg as SVGSVGElement
}

const boxOf = (svg: Element) => {
  const { width, height } = svg.getBoundingClientRect()
  return { width, height }
}

/** lucide 图标带 lucide-<名字> 的类名 */
const lucideName = (svg: Element) => [...svg.classList].find((name) => name.startsWith('lucide-'))

describe('顶部栏的图标（宽屏）', () => {
  it('搜索框里是 lucide 的搜索图标，16 × 16；深浅色切换三项各是太阳、月亮、显示器（lucide 的 sun、moon、airplay），14 × 14；不需要等按需加载', async () => {
    const screen = await renderAt('/tokens/color')
    const search = svgIn(screen.getByRole('button', { name: '搜索', exact: true }).element(), '搜索框')
    expect(lucideName(search)).toBe('lucide-search')
    expect(boxOf(search)).toEqual({ width: 16, height: 16 })
    expect(search.getAttribute('fill'), '线条图标保持 fill="none"（不能被涂黑）').toBe('none')

    for (const [name, icon] of [
      ['浅色', 'lucide-sun'],
      ['深色', 'lucide-moon'],
      ['跟随系统', 'lucide-airplay'],
    ] as const) {
      const svg = svgIn(screen.getByRole('radio', { name, exact: true }).element(), `「${name}」`)
      expect(lucideName(svg), `「${name}」用的图标`).toBe(icon)
      expect(boxOf(svg), `「${name}」的图标尺寸（HeroUI 实测：26 的切换项减去两侧内边距 6）`).toEqual({ width: 14, height: 14 })
      expect(svg.getAttribute('fill'), `「${name}」画成实心，与 HeroUI 一样给图标加 fill="currentColor"`).toBe('currentColor')
    }
  })

  it('顶部栏里所有图标都对读屏隐藏：控件的名称由 aria-label 或文字给，图标不再另报一遍', async () => {
    const screen = await renderAt('/tokens/color')
    await expect.element(screen.getByRole('button', { name: '搜索', exact: true })).toBeInTheDocument()
    const icons = [...document.querySelectorAll('.docs-header svg')]
    expect(icons.length, '顶部栏至少有搜索图标和三个切换图标').toBeGreaterThanOrEqual(4)
    for (const icon of icons) {
      expect(icon.getAttribute('aria-hidden'), '顶部栏的图标应该 aria-hidden').toBe('true')
      const control = icon.closest('button, a')
      expect(control, '图标应该在按钮或链接里').not.toBeNull()
      const name = control!.getAttribute('aria-label') ?? control!.textContent?.trim()
      expect(name, '装着图标的控件要有可访问名称').toBeTruthy()
    }
  })
})

describe('窄屏：菜单按钮与抽屉', () => {
  it('菜单按钮是 lucide 的 panel-left（HeroUI 窄屏的「Open Sidebar」同一个图标），18 × 18；抽屉里「关闭目录」是 Gravity 的关闭图标，16 × 16', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/components/Button')
    const menu = screen.getByRole('button', { name: '打开目录' })
    const menuIcon = svgIn(menu.element(), '「打开目录」按钮')
    expect(lucideName(menuIcon)).toBe('lucide-panel-left')
    expect(boxOf(menuIcon)).toEqual({ width: 18, height: 18 })
    expect(menuIcon.getAttribute('aria-hidden')).toBe('true')

    await menu.click()
    const drawer = screen.getByRole('dialog', { name: '目录' })
    await expect.element(drawer).toBeInTheDocument()
    const close = svgIn(drawer.getByRole('button', { name: '关闭目录' }).element(), '「关闭目录」按钮')
    expect(close.querySelector('path')!.getAttribute('d'), '关闭图标是 Gravity UI 的 xmark').toBe(pathData(xmarkSvg))
    expect(boxOf(close)).toEqual({ width: 16, height: 16 })
    expect(close.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('搜索弹窗', () => {
  it('输入框前的搜索图标是 lucide 的 search，20 × 20（HeroUI 弹窗里的实测）', async () => {
    const screen = await renderAt('/tokens/color')
    await screen.getByRole('button', { name: '搜索', exact: true }).click()
    const dialog = screen.getByRole('dialog', { name: '搜索文档' })
    await expect.element(dialog).toBeInTheDocument()
    const svg = svgIn(dialog.element().querySelector('.docs-search-input-row'), '搜索弹窗的输入行')
    expect(lucideName(svg)).toBe('lucide-search')
    expect(boxOf(svg)).toEqual({ width: 20, height: 20 })
    expect(svg.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('代码块', () => {
  it('复制按钮是 Gravity 的 copy（HeroUI 代码块同一个图标），16 × 16，对读屏隐藏；点了之后换成 check，过一会儿换回来', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await render(<CodeBlock code="<Button />" language="tsx" />)
    // 点了以后按钮的可访问名称会变成「已复制」：先拿到元素，后面不再按名称找
    const button = screen.getByRole('button', { name: '复制代码' })
    const buttonElement = button.element()
    const icon = () => svgIn(buttonElement, '复制按钮')
    expect(icon().querySelector('path')!.getAttribute('d')).toBe(pathData(copySvg))
    expect(boxOf(icon())).toEqual({ width: 16, height: 16 })
    expect(icon().getAttribute('aria-hidden')).toBe('true')

    holdCopyFeedback()
    await button.click()
    await expect.element(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
    expect(icon().querySelector('path')!.getAttribute('d'), '复制成功后图标换成 check').toBe(pathData(checkSvg))
    vi.advanceTimersByTime(COPY_FEEDBACK_MS)
    await expect.poll(() => icon().querySelector('path')!.getAttribute('d'), LAZY_WAIT).toBe(pathData(copySvg))
  })

  it('「展开代码」「收起代码」与 HeroUI 一样只有文字，没有图标', async () => {
    const long = Array.from({ length: 40 }, (_, i) => `const line${i} = ${i}`).join('\n')
    const screen = await render(<CodeBlock code={long} language="tsx" />)
    const toggle = screen.getByRole('button', { name: '展开代码' })
    await expect.element(toggle).toBeInTheDocument()
    expect(toggle.element().querySelector('svg'), '折叠按钮里没有图标').toBeNull()
    await toggle.click()
    expect(screen.getByRole('button', { name: '收起代码' }).element().querySelector('svg')).toBeNull()
  })
})

// 设计变量行里「详情」展开后的复制按钮（CSS 变量、工具类各一个）：12 × 12 是 DocsIcon 的 size={12}（TokenRow.tsx）、样式表里 [data-size='12'] 那条规则一起给的。
// 原来没有任何断言：删掉样式表里那条规则，这两个图标悄悄变回默认的 16，所有用例照样通过（F2 评审 M7，变异实测）。
describe('设计变量行', () => {
  const TOKEN: TokenEntry = {
    path: 'space.9',
    cssVar: '--space-9',
    tier: 'semantic',
    type: 'dimension',
    value: '9px',
    label: '间距·9',
    provisional: false,
    figmaPath: 'space/9',
    description: '测试用的变量。',
    utilities: ['p-9'],
  }

  it('「详情」里 CSS 变量与工具类的复制按钮是 Gravity 的 copy，12 × 12（布局尺寸与计算出的宽高都是），对读屏隐藏', async () => {
    const screen = await render(<TokenRow token={TOKEN} preview={<div />} />)
    await screen.getByText('详情').click()
    for (const name of ['复制 var(--space-9)', '复制 p-9']) {
      const icon = svgIn(screen.getByRole('button', { name }).element(), name)
      expect(icon.querySelector('path')!.getAttribute('d'), `${name}：是 copy 图标`).toBe(pathData(copySvg))
      expect(boxOf(icon), `${name}：图标 12 × 12`).toEqual({ width: 12, height: 12 })
      expect([getComputedStyle(icon).width, getComputedStyle(icon).height], `${name}：样式表给的宽高`).toEqual(['12px', '12px'])
      expect(icon.getAttribute('aria-hidden')).toBe('true')
    }
  })
})

describe('组件页头部与本页目录', () => {
  beforeEach(() => {
    lightPreviewFrames()
  })

  it('「复制为 Markdown」是 Gravity 的 copy，16 × 16；复制成功后换成 check；Figma 小标签是外链图标、源码小标签是 code 图标，16 × 16', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const withFigma = allContracts.find((c) => c.figma)!
    const screen = await renderAt(`/components/${withFigma.name}`)
    const markdown = screen.getByRole('button', { name: '复制为 Markdown' })
    await expect.element(markdown).toBeInTheDocument()
    // 点了以后按钮文字变成「已复制」，可访问名称跟着变：先拿到元素，后面不再按名称找
    const markdownElement = markdown.element()
    const markdownIcon = () => svgIn(markdownElement, '「复制为 Markdown」')
    expect(markdownIcon().querySelector('path')!.getAttribute('d')).toBe(pathData(copySvg))
    expect(boxOf(markdownIcon())).toEqual({ width: 16, height: 16 })

    const figma = svgIn(screen.getByRole('link', { name: 'Figma' }).element(), 'Figma 小标签')
    expect(figma.querySelector('path')!.getAttribute('d'), 'Figma 是外部链接，用外链图标').toBe(pathData(arrowUpRightFromSquareSvg))
    expect(boxOf(figma)).toEqual({ width: 16, height: 16 })
    const source = svgIn(screen.getByRole('button', { name: '源码' }).element(), '源码小标签')
    expect(source.querySelector('path')!.getAttribute('d')).toBe(pathData(codeSvg))
    expect(boxOf(source)).toEqual({ width: 16, height: 16 })

    // 详情没加载完时按钮是 aria-disabled，点了不做事：等它可以点
    await expect.element(markdown).toHaveAttribute('aria-disabled', 'false')
    holdCopyFeedback()
    await markdown.click()
    await expect.element(screen.getByRole('button', { name: '已复制', exact: true })).toBeInTheDocument()
    expect(markdownIcon().querySelector('path')!.getAttribute('d'), '复制成功后图标换成 check').toBe(pathData(checkSvg))
  })

  it('本页目录的标题前有 lucide 的 text 图标，16 × 16，对读屏隐藏（标题文字仍是「本页目录」）', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
    const title = document.querySelector('nav[aria-label="本页目录"] .docs-toc-title')!
    const svg = svgIn(title, '本页目录的标题')
    expect(lucideName(svg)).toBe('lucide-text')
    expect(boxOf(svg)).toEqual({ width: 16, height: 16 })
    expect(svg.getAttribute('aria-hidden')).toBe('true')
    expect(title.textContent).toBe('本页目录')
  })

  it('外壳与页面上的图标一律对读屏隐藏：在按钮或链接里的，控件有可访问名称；不在控件里的（本页目录标题），旁边有可见文字', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('button', { name: '复制为 Markdown' })).toBeInTheDocument()
    await expect.poll(() => document.querySelectorAll('.docs-code-copy').length, LAZY_WAIT).toBeGreaterThan(0)
    const icons = [...document.querySelectorAll('[data-docs-article] svg, .docs-header svg, .docs-toc svg')].filter((svg) => !svg.closest('iframe'))
    expect(icons.length).toBeGreaterThan(5)
    for (const icon of icons) {
      const where = `${icon.outerHTML.slice(0, 80)}，父元素 ${icon.parentElement?.outerHTML.slice(0, 160)}`
      expect(icon.getAttribute('aria-hidden'), `图标应该 aria-hidden：${where}`).toBe('true')
      // 名称从哪来：按钮、链接的 aria-label 或文字；不在控件里的图标，来自它旁边的可见文字
      const holder = icon.closest('button, a') ?? icon.parentElement!
      expect(holder.getAttribute('aria-label') ?? holder.textContent?.trim(), `装着图标的元素要有可访问名称或可见文字：${where}`).toBeTruthy()
    }
  })
})
