// 文档站的下拉框（设计负责人 2026-10-14「下拉框的样式修复一下」，附图是页面详情 /pages/cart 的「状态」下拉框）。
// 文档站有三个原生 <select>：页面详情的「状态」、动效页的「时长」「缓动」，原来是浏览器自带外观（appearance: auto），各浏览器长得不一样，
// 与外壳的其他控件不统一。现在三处共用 controls/DocsSelect.tsx：仍是原生 <select>（保留系统的选项弹层与可访问性），只改外观——
// appearance: none、自绘的向下箭头（文档站图标里 Gravity UI 的 chevron-down）、与顶部搜索框一致的高度（32）、圆角（12）、左内边距（10）与字号（docs.text.nav），
// 1px 边框（docs.color.border）、卡片底（docs.color.surface）；悬停时箭头变成正文色，键盘焦点有可见的焦点环（浏览器默认的焦点样式，与外壳其他控件一样），禁用时文字与箭头变弱、光标是禁止。
// 每一处都核对一遍，深浅两个主题都核对颜色。改选项后页面状态照旧切换的原有用例在 docs.test.tsx。
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'

const DESKTOP = { width: 1280, height: 960 }

afterEach(() => {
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

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

/** 用一个临时元素量某一组类的实际样式：预期的颜色、字体由类名说，不在测试里再抄一遍数值 */
function styleOfClass(className: string) {
  const probe = document.createElement('span')
  probe.className = className
  document.body.append(probe)
  const style = getComputedStyle(probe)
  const result = { color: style.color, backgroundColor: style.backgroundColor, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight }
  probe.remove()
  return result
}

/** 三处下拉框：所在页面与可访问名称（label 里的文字） */
const PLACES = [
  ['/pages/cart', '状态'],
  ['/tokens/motion', '时长'],
  ['/tokens/motion', '缓动'],
] as const

async function selectAt(screen: Screen, name: string) {
  const locator = screen.getByRole('combobox', { name: new RegExp(`^${name}`) })
  await expect.element(locator).toBeInTheDocument()
  return locator.element() as HTMLSelectElement
}

/** 下拉框旁边的箭头：与 <select> 同在一个外层里的图标（对读屏隐藏） */
const arrowOf = (select: HTMLSelectElement) => select.parentElement!.querySelector<SVGElement>('svg')

describe.each(PLACES)('%s 的「%s」下拉框', (path, name) => {
  it('外观统一：appearance: none；高度、圆角、左内边距、字体与顶部搜索框一致（--size-32、--radius-12、--space-10、docs.text.nav）；1px 边框', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt(path)
    const select = await selectAt(screen, name)
    const style = getComputedStyle(select)
    expect(style.appearance, '不用浏览器自带外观').toBe('none')

    const trigger = screen.getByRole('button', { name: /搜索/ }).element() as HTMLElement
    const triggerStyle = getComputedStyle(trigger)
    expect(select.getBoundingClientRect().height, '高度是 --size-32').toBe(parseFloat(cssVar('--size-32')))
    expect(select.getBoundingClientRect().height, '与顶部搜索框同高').toBe(trigger.getBoundingClientRect().height)
    expect(style.borderTopLeftRadius, '圆角是 --radius-12').toBe(cssVar('--radius-12'))
    expect(style.borderTopLeftRadius, '与顶部搜索框同样的圆角').toBe(triggerStyle.borderTopLeftRadius)
    expect(style.paddingLeft, '左内边距是 --space-10，与顶部搜索框相同').toBe(triggerStyle.paddingLeft)
    expect([style.fontFamily, style.fontSize, style.fontWeight], '字体与顶部搜索框相同（docs.text.nav）').toEqual([triggerStyle.fontFamily, triggerStyle.fontSize, triggerStyle.fontWeight])
    expect([style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth], '四边 1px 边框').toEqual(Array(4).fill(cssVar('--size-1')))
    expect(style.borderTopStyle).toBe('solid')
    expect(style.cursor, '手形光标').toBe('pointer')
  })

  it('自绘的向下箭头：在下拉框里面靠右、垂直居中，对读屏隐藏，不挡点击；文字不压到箭头上', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt(path)
    const select = await selectAt(screen, name)
    const arrow = arrowOf(select)
    expect(arrow, '有箭头').not.toBeNull()
    expect(arrow!.getAttribute('aria-hidden')).toBe('true')
    expect(getComputedStyle(arrow!).pointerEvents, '点箭头等于点下拉框').toBe('none')
    const box = select.getBoundingClientRect()
    const icon = arrow!.getBoundingClientRect()
    expect([icon.width, icon.height], '16 × 16').toEqual([parseFloat(cssVar('--size-16')), parseFloat(cssVar('--size-16'))])
    expect(icon.left >= box.left && icon.right <= box.right, '箭头在下拉框里面').toBe(true)
    expect(box.right - icon.right, '离右边 --space-10').toBeCloseTo(parseFloat(cssVar('--space-10')), 0)
    expect(icon.top - box.top, '垂直居中').toBeCloseTo(box.bottom - icon.bottom, 0)
    const style = getComputedStyle(select)
    expect(parseFloat(style.paddingRight), '右内边距给箭头留出位置').toBeGreaterThanOrEqual(box.right - icon.left)
  })

  it('悬停时箭头变成正文色；键盘焦点有可见的焦点环', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt(path)
    const select = await selectAt(screen, name)
    const arrow = arrowOf(select)!
    const fg = styleOfClass('docs-fg').color
    expect(getComputedStyle(arrow).color, '平时箭头是次级文字色').toBe(styleOfClass('docs-fg-muted').color)
    await userEvent.hover(select)
    await expect.poll(() => getComputedStyle(arrow).color, { message: '悬停时箭头是正文色' }).toBe(fg)

    select.focus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement, '键盘把焦点放回下拉框').toBe(select)
    expect(select.matches(':focus-visible'), '键盘焦点').toBe(true)
    const style = getComputedStyle(select)
    expect(style.outlineStyle, '焦点环').not.toBe('none')
    expect(parseFloat(style.outlineWidth), '焦点环有宽度').toBeGreaterThan(0)
  })

  it('禁用：光标是禁止，文字与箭头是弱化文字色，悬停时箭头不变', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt(path)
    const select = await selectAt(screen, name)
    const arrow = arrowOf(select)!
    // 文档站现在没有禁用的下拉框，样式按 :disabled 写：直接把这一个设成禁用来核对
    select.disabled = true
    try {
      const subtle = styleOfClass('docs-fg-subtle').color
      expect(getComputedStyle(select).cursor).toBe('not-allowed')
      expect(getComputedStyle(select).color, '文字').toBe(subtle)
      expect(getComputedStyle(arrow).color, '箭头').toBe(subtle)
      await userEvent.hover(select)
      expect(getComputedStyle(arrow).color, '悬停时箭头不变').toBe(subtle)
    } finally {
      select.disabled = false
    }
  })

  it.each(['浅色', '深色'] as const)('%s主题：底色是卡片底（docs.color.surface）、边框是 docs.color.border、文字是正文色', async (label) => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt(path)
    await screen.getByRole('radio', { name: label }).click()
    const select = await selectAt(screen, name)
    const style = getComputedStyle(select)
    expect(style.backgroundColor, '底色').toBe(styleOfClass('docs-bg-surface').backgroundColor)
    expect(style.borderTopColor, '边框').toBe(borderColorOfClass())
    expect(style.color, '文字').toBe(styleOfClass('docs-fg').color)
  })
})

/** docs.color.border 的实际颜色：用一个带 docs-border 类、1px 实线边框的临时元素量 */
function borderColorOfClass() {
  const probe = document.createElement('span')
  probe.className = 'border docs-border'
  document.body.append(probe)
  const color = getComputedStyle(probe).borderTopColor
  probe.remove()
  return color
}

describe('改选项照旧切换页面状态', () => {
  it('/pages/cart：选「购物车空态」，预览地址带上 state=empty', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/pages/cart')
    const select = screen.getByRole('combobox', { name: /^状态/ })
    await expect.element(select).toBeInTheDocument()
    await select.selectOptions('empty')
    await expect.element(screen.getByTitle('页面预览')).toHaveAttribute('src', expect.stringContaining('state=empty'))
  })
})

// 评审修复（主会话裁定，2026-10-14）：动效页那一行原来是 32 高的下拉框挨着约 24 高、12 号字的「播放」小按钮。「播放」改成与下拉框同高（32），
// 样式取文档站现有按钮（.docs-link-chip 的高度、左右内边距、全圆角与 docs.text.label 文字），颜色仍是强调色（演示区的底就是 surface-muted，
// 小标签的灰底放上去看不出来）；标签、下拉框、按钮垂直居中对齐
describe('动效页那一行：「播放」与下拉框同高，标签、下拉框、按钮垂直居中', () => {
  /** 用一个临时元素量某一组类的样式（高度、内边距、圆角、文字） */
  function chipStyle() {
    const probe = document.createElement('a')
    probe.className = 'docs-link-chip docs-text-label'
    probe.textContent = '链接'
    document.body.append(probe)
    const style = getComputedStyle(probe)
    const result = { height: probe.getBoundingClientRect().height, paddingLeft: style.paddingLeft, paddingRight: style.paddingRight, radius: style.borderTopLeftRadius, font: [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight] }
    probe.remove()
    return result
  }

  it.each(['浅色', '深色'] as const)('%s主题：「播放」高 --size-32，与下拉框同高；高度、内边距、圆角、文字同文档站的链接小标签；强调色底、强调色上的文字', async (label) => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/tokens/motion')
    await screen.getByRole('radio', { name: label }).click()
    const play = screen.getByRole('button', { name: '播放' })
    await expect.element(play).toBeInTheDocument()
    const button = play.element() as HTMLElement
    const select = await selectAt(screen, '时长')
    const style = getComputedStyle(button)
    const chip = chipStyle()
    expect(button.getBoundingClientRect().height, '高 --size-32').toBe(parseFloat(cssVar('--size-32')))
    expect(button.getBoundingClientRect().height, '与下拉框同高').toBe(select.getBoundingClientRect().height)
    expect({ height: button.getBoundingClientRect().height, paddingLeft: style.paddingLeft, paddingRight: style.paddingRight, radius: style.borderTopLeftRadius, font: [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight] }, '同链接小标签').toEqual(chip)
    expect(style.backgroundColor, '强调色底').toBe(styleOfClass('docs-bg-accent').backgroundColor)
    expect(style.color, '强调色上的文字').toBe(styleOfClass('docs-fg-on-accent').color)
    expect(style.cursor, '手形光标').toBe('pointer')
  })

  it('标签、两个下拉框、「播放」的垂直中心在同一条线上', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/tokens/motion')
    const play = screen.getByRole('button', { name: '播放' })
    await expect.element(play).toBeInTheDocument()
    const duration = await selectAt(screen, '时长')
    const easing = await selectAt(screen, '缓动')
    const labels = [duration, easing].map((select) => select.closest('label')!.querySelector('span')!)
    const center = (element: Element) => {
      const box = element.getBoundingClientRect()
      return box.top + box.height / 2
    }
    const reference = center(play.element())
    for (const element of [duration, easing, ...labels]) expect(center(element), element.textContent ?? '').toBeCloseTo(reference, 0)
  })
})
