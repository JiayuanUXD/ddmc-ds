// ⌘K 搜索（方案 §6）：打开、搜中文、键盘选择并跳转、Esc 关闭并归还焦点、最近搜索、存储不可用；
// 以及评审修复轮补的：输入法组字、空结果播报、鼠标选择与点遮罩关闭、矮屏限高、命中字对比度、最近搜索的存储读写。
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { pushRecent, readRecent, RECENT_LIMIT, RECENT_STORAGE_KEY } from '../../src/search/recent.js'
import type { SearchDoc } from '../../src/search/search-core.js'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY)
  } catch {
    // 恢复 mock 后已经正常
  }
  // 个别用例直接改 <html data-theme> 来看深浅色下的样子
  delete document.documentElement.dataset.theme
})

describe('全站搜索', () => {
  it('⌘K 打开，搜「按钮」，回车跳到 Button 组件页', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const input = screen.getByRole('combobox')
    await expect.element(input).toBeInTheDocument()
    await input.fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
  })

  it('点顶部搜索框打开，Esc 关闭后焦点回到搜索框', async () => {
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await trigger.click()
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
    expect(document.activeElement).toBe(trigger.element())
  })

  it('搜设计变量路径，跳到类别页锚点', async () => {
    const screen = await renderAt('/components/Button')
    await userEvent.keyboard('{Control>}k{/Control}')
    await screen.getByRole('combobox').fill('color.text.primary')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color#token-color.text.primary')
  })

  it('选过的结果出现在下次打开时的「最近搜索」里', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await expect.element(screen.getByRole('group', { name: '最近搜索' })).toBeInTheDocument()
  })

  it('本地存储读写抛异常：搜索照常可用，不显示最近搜索', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    expect(document.querySelector('[role="group"][aria-label="最近搜索"]')).toBeNull()
  })
})

// 组合框模式下焦点始终留在输入框里，浏览器不会替我们把 aria-activedescendant 指向的选项滚进视野：
// 结果多到要滚动时（搜「按钮」有 40 条），选中项要自己保持在列表的可见范围内。
describe('结果列表滚动', () => {
  const listbox = () => document.querySelector<HTMLElement>('[role="listbox"]')!
  const activeOption = () => document.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')!
  const firstOption = () => document.querySelector<HTMLElement>('[role="option"]')!
  // 滚动位置取整、选项高度带小数，滚到位后选项边缘与列表边缘可能差不到 1 像素，所以留 1 像素的容差
  const SUBPIXEL = 1
  const visibleInList = (option: HTMLElement) => {
    const box = option.getBoundingClientRect()
    const list = listbox().getBoundingClientRect()
    return box.top >= list.top - SUBPIXEL && box.bottom <= list.bottom + SUBPIXEL
  }

  it('上下键一路按下去，选中项始终在结果列表的可见范围内', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    expect(listbox().scrollHeight, '前提：结果多到需要滚动，否则这条用例什么也没验证').toBeGreaterThan(listbox().clientHeight)

    await userEvent.keyboard('{ArrowDown}'.repeat(20))
    await expect.poll(() => visibleInList(activeOption())).toBe(true)

    await userEvent.keyboard('{ArrowUp}'.repeat(20))
    await expect.poll(() => visibleInList(activeOption())).toBe(true)
    expect(activeOption()).toBe(firstOption())
  })

  it('改了搜索词，结果列表回到顶部，第一项在可见范围内', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const input = screen.getByRole('combobox')
    await input.fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}'.repeat(20))
    await expect.poll(() => listbox().scrollTop).toBeGreaterThan(0)

    await input.fill('按')
    await expect.poll(() => visibleInList(firstOption())).toBe(true)
  })
})

// 评审 I1：拼音输入法里，回车是把敲下的字母原样上屏，方向键是翻候选词，都是输入法自己的按键。搜索弹窗要是把它们
// 当成「选中并跳转」「移动选中项」，用户输入英文标识符（button、color.text……）时会在没打完的地方被带走。
// 组字状态没法靠真实键盘在 Chromium 里造出来，所以直接派发原生 keydown，按各浏览器的实际形状构造。
describe('输入法组字期间的按键', () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 100))
  const currentPath = () => document.querySelector('[data-testid="location"]')!.textContent

  async function openWithResults() {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const combobox = screen.getByRole('combobox')
    await combobox.fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    return { screen, input: combobox.element() as HTMLInputElement }
  }

  it('Chrome / Firefox：组字期间的回车（isComposing 为 true）不选中、不跳转、不关弹窗，事件也不被拦截', async () => {
    const { screen, input } = await openWithResults()
    const event = new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })
    input.dispatchEvent(event)
    await settle()
    expect(event.defaultPrevented, '这个回车是输入法要用的，不能被拦截').toBe(false)
    expect(document.querySelector('dialog[open]'), '弹窗不该关').not.toBeNull()
    expect(currentPath()).toBe('/tokens/color')

    // 对照：组字结束后的回车照常选中并跳转
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button')
  })

  it('Safari：组字结束后才发出的确认回车（isComposing 已是 false，keyCode 为 229）同样不选中、不跳转', async () => {
    const { input } = await openWithResults()
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    Object.defineProperty(event, 'keyCode', { value: 229 })
    expect(event.isComposing, '前提：这正是 Safari 的形状，isComposing 已经是 false').toBe(false)
    input.dispatchEvent(event)
    await settle()
    expect(event.defaultPrevented).toBe(false)
    expect(document.querySelector('dialog[open]'), '弹窗不该关').not.toBeNull()
    expect(currentPath()).toBe('/tokens/color')
  })

  it('组字期间的方向键（翻候选词）不移动选中项，事件也不被拦截', async () => {
    const { input } = await openWithResults()
    expect(input.getAttribute('aria-activedescendant')).toBe('docs-search-option-0')
    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', isComposing: true, bubbles: true, cancelable: true })
    input.dispatchEvent(event)
    await settle()
    expect(event.defaultPrevented).toBe(false)
    expect(input.getAttribute('aria-activedescendant')).toBe('docs-search-option-0')

    // 对照：不在组字时，方向键照常移动选中项
    await userEvent.keyboard('{ArrowDown}')
    await expect.poll(() => input.getAttribute('aria-activedescendant')).toBe('docs-search-option-1')
  })
})

// 评审 M3：弹窗已经开着时再按 ⌘K，launcher 不能把「关闭后要回去的地方」改记成弹窗自己的输入框。
// 原生 <dialog> 关闭时本来就会把焦点还给打开前的元素，最终焦点位置看不出区别；这里盯的是 launcher 自己的
// 归还焦点调用（给不支持原生归还的旧浏览器兜底）落在哪个元素上。
describe('弹窗开着时再按 ⌘K', () => {
  it('关闭后 launcher 归还焦点的对象仍是打开前的触发按钮', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await trigger.click()
    await expect.element(screen.getByRole('combobox')).toBeInTheDocument()
    await userEvent.keyboard('{Meta>}k{/Meta}')
    focus.mockClear()

    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
    expect(focus.mock.contexts, 'launcher 应该把焦点交还给触发按钮').toContain(trigger.element())
    expect(document.activeElement).toBe(trigger.element())
  })
})

// 评审 M2、M5：空结果的提示不能放进 role="listbox"（列表里只能是分组和选项），要放在 role="status" 里让读屏播报；
// 输入框要有名字，aria-expanded 要反映有没有选项可展示。
describe('无障碍：输入框、列表与空结果提示', () => {
  it('输入框有名字；有选项时 aria-expanded 为 true，没有时为 false', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const combobox = screen.getByRole('combobox', { name: '搜索文档' })
    await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
    await combobox.fill('按钮')
    await expect.element(combobox).toHaveAttribute('aria-expanded', 'true')
    await combobox.fill('zzzzqqqq')
    await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
  })

  it('没有结果：提示放在 role="status" 里，列表里没有选项也没有别的内容', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('  zzzzqqqq ')
    const dialog = screen.getByRole('dialog', { name: '搜索文档' })
    await expect.element(dialog.getByRole('status')).toHaveTextContent('没有找到「zzzzqqqq」相关的内容')
    expect(document.querySelectorAll('[role="option"]')).toHaveLength(0)
    const list = document.querySelector('[role="listbox"]')!
    expect(list.children, '列表里只放分组和选项，提示放在列表外面').toHaveLength(0)
  })

  it('有结果时，列表的直接子元素都是分组，提示不出现', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    const list = document.querySelector('[role="listbox"]')!
    const roles = [...list.children].map((child) => child.getAttribute('role'))
    expect(roles.length).toBeGreaterThan(0)
    expect(roles.every((role) => role === 'group'), `列表的直接子元素只该是分组：${roles.join('、')}`).toBe(true)
    const status = document.querySelector('dialog')!.querySelector('[role="status"]')
    expect(status?.textContent ?? '', '有结果时不该出现「没有找到」').not.toContain('没有找到')
  })
})

// 评审 M9：鼠标选择、点遮罩关闭。
describe('鼠标操作', () => {
  it('用鼠标点结果：跳到它的地址，弹窗关闭', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill('按钮')
    // 选一条不是当前选中项的，证明跳的是被点的那条
    await screen.getByRole('option', { name: /SelectButton/ }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/SelectButton')
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).not.toBeInTheDocument()
  })

  it('点遮罩关闭弹窗；点弹窗里面（输入框所在的行）不关', async () => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const combobox = screen.getByRole('combobox')
    await expect.element(combobox).toBeInTheDocument()
    const dialog = screen.getByRole('dialog', { name: '搜索文档' })

    await combobox.click()
    expect(document.querySelector('dialog[open]'), '点弹窗里面不该关').not.toBeNull()

    // 遮罩铺满整个视口，点在弹窗左边缘外面 8 像素；浏览器把这次点击算在 <dialog> 元素本身上
    await userEvent.click(dialog, { position: { x: -8, y: 8 } })
    await expect.element(dialog).not.toBeInTheDocument()
  })
})

// 评审 M4：弹窗离视口顶部 200，最高 545。矮屏（比如 1366×768 的笔记本，浏览器界面占掉一部分）放不下时，
// 弹窗要跟着收短，结果列表在弹窗里滚动，不能有一截掉出屏幕、永远点不到。
describe('矮屏', () => {
  it('弹窗底边不掉出视口，结果列表在弹窗里滚动，键盘一路按到最后一条也看得见', async () => {
    const original = { width: window.innerWidth, height: window.innerHeight }
    await page.viewport(original.width, 600)
    try {
      expect(window.innerHeight, '前提：视口确实变矮了').toBe(600)
      const screen = await renderAt('/tokens/color')
      await userEvent.keyboard('{Meta>}k{/Meta}')
      await screen.getByRole('combobox').fill('按钮')
      await expect.element(screen.getByRole('option').first()).toBeInTheDocument()

      const dialogBox = document.querySelector('dialog')!.getBoundingClientRect()
      expect(dialogBox.bottom, '弹窗底边不能掉出视口').toBeLessThanOrEqual(window.innerHeight)
      const list = document.querySelector<HTMLElement>('[role="listbox"]')!
      expect(list.scrollHeight, '结果多，列表要自己滚动').toBeGreaterThan(list.clientHeight)

      const last = document.querySelectorAll('[role="option"]').length - 1
      await userEvent.keyboard('{ArrowDown}'.repeat(last))
      await expect
        .poll(() => {
          const box = document.querySelector('[role="option"][aria-selected="true"]')!.getBoundingClientRect()
          return box.top >= 0 && box.bottom <= window.innerHeight
        })
        .toBe(true)
    } finally {
      await page.viewport(original.width, original.height)
    }
  })
})

// 评审 M1、M6：Esc 按键框和命中的字，在浅色、深色主题下都要看得清。
describe.each(['light', 'dark'] as const)('%s 主题下的弹窗外观', (theme) => {
  type Rgba = [number, number, number, number]
  /** 计算样式里的 rgb()/rgba() 转成 [r, g, b, a]；别的写法直接报错，免得算出 NaN 还通过 */
  function parseRgba(css: string): Rgba {
    const match = css.match(/^rgba?\((.+)\)$/)
    if (!match) throw new Error(`认不出的颜色写法：${css}`)
    const [r, g, b, a = 1] = match[1]!.split(/[\s,/]+/).filter(Boolean).map(Number)
    return [r!, g!, b!, a]
  }
  /** top 叠在 bottom 上（bottom 不透明时结果不透明） */
  function over(top: Rgba, bottom: Rgba): Rgba {
    const alpha = top[3] + bottom[3] * (1 - top[3])
    if (alpha === 0) return [0, 0, 0, 0]
    const mix = (i: 0 | 1 | 2) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / alpha
    return [mix(0), mix(1), mix(2), alpha]
  }
  /** 元素实际看到的底色：从最外层祖先往里，逐层叠上各自的背景色 */
  function effectiveBackground(element: Element): Rgba {
    const layers: Rgba[] = []
    for (let node: Element | null = element; node; node = node.parentElement) layers.push(parseRgba(getComputedStyle(node).backgroundColor))
    return layers.reduceRight((below, layer) => over(layer, below), [255, 255, 255, 1] as Rgba)
  }
  function luminance([r, g, b]: Rgba): number {
    const linear = (value: number) => {
      const s = value / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
  }
  function contrast(a: Rgba, b: Rgba): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (light! + 0.05) / (dark! + 0.05)
  }

  async function openDialog(query?: string) {
    const screen = await renderAt('/tokens/color')
    document.documentElement.dataset.theme = theme
    await userEvent.keyboard('{Meta>}k{/Meta}')
    const combobox = screen.getByRole('combobox')
    await expect.element(combobox).toBeInTheDocument()
    if (query) {
      await combobox.fill(query)
      await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    }
    return screen
  }

  it('Esc 按键框的底色与弹窗底色不同，看得出来', async () => {
    await openDialog()
    const dialog = document.querySelector('dialog')!
    expect(getComputedStyle(dialog.querySelector('kbd')!).backgroundColor).not.toBe(getComputedStyle(dialog).backgroundColor)
  })

  it('命中的字保持正文颜色，用底色、字重和下划线标出，文字与底色的对比度不低于 4.5:1', async () => {
    await openDialog('按钮')
    const marks = [...document.querySelectorAll<HTMLElement>('mark')]
    expect(marks.length).toBeGreaterThan(0)
    for (const mark of marks) {
      const style = getComputedStyle(mark)
      const around = getComputedStyle(mark.parentElement!)
      expect(style.color, '命中的字不再用强调色，颜色跟周围的字一致').toBe(around.color)
      expect(Number(style.fontWeight), '命中的字要比周围的字重').toBeGreaterThan(Number(around.fontWeight))
      expect(style.textDecorationLine, '底色在两个主题下都很淡，命中的字还要有下划线').toContain('underline')
      expect(style.backgroundColor, '命中的字要带底色').not.toBe('rgba(0, 0, 0, 0)')
      const background = effectiveBackground(mark)
      expect(contrast(over(parseRgba(style.color), background), background)).toBeGreaterThanOrEqual(4.5)
    }
  })

  // 最终评审复查（P35）：副标题里的命中（最终评审 M3）原来没有测试守着对比度——上面那条用「按钮」搜，命中只在标题里。副标题是次级文字色，
  // 落在同一块浅底上，实测浅色 8.0:1；深色下选中的那一行（底色是 surface-muted）5.9:1、没选中的行 7.3:1（当初注释里写的「深色约 7:1」只对没选中的行），
  // 都不低于 4.5:1。第一条结果默认就是选中的，所以最低的那一档也在检查范围内。
  it.each([
    ['Button', '组件英文名'],
    ['color.text', '设计变量路径'],
  ])('搜「%s」（%s）：副标题里命中的字，文字与底色的对比度不低于 4.5:1', async (query) => {
    await openDialog(query)
    const marks = [...document.querySelectorAll<HTMLElement>('.docs-search-subtitle mark')]
    expect(marks.length, '前提：命中在副标题里').toBeGreaterThan(0)
    for (const mark of marks) {
      const style = getComputedStyle(mark)
      const background = effectiveBackground(mark)
      expect(contrast(over(parseRgba(style.color), background), background), `「${mark.textContent}」的对比度`).toBeGreaterThanOrEqual(4.5)
    }
  })
})

// 最终评审 M3：方案 §6「匹配到的文字加高亮」。英文名、设计变量路径显示在副标题里，命中在那里时原来一个 <mark> 都没有
// （工程师多半搜英文或路径）。副标题里的命中同样标出，字号、行高跟着副标题走，字形不跳。
describe('副标题（英文名、路径）里的命中也高亮', () => {
  it.each([
    ['Button', '组件英文名，完全匹配'],
    ['butt', '组件英文名，前缀、不分大小写'],
    ['color.text', '设计变量路径'],
  ])('搜「%s」（%s）：第一条结果的副标题里命中的部分带 <mark>', async (query) => {
    const screen = await renderAt('/tokens/color')
    await userEvent.keyboard('{Meta>}k{/Meta}')
    await screen.getByRole('combobox').fill(query)
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    const subtitle = document.querySelector('[role="option"]')!.lastElementChild as HTMLElement
    expect(subtitle.textContent!.toLowerCase(), '前提：命中确实在副标题里').toContain(query.toLowerCase())
    const marks = [...subtitle.querySelectorAll('mark')]
    expect(marks.map((mark) => mark.textContent!.toLowerCase())).toEqual([query.toLowerCase()])
    const mark = getComputedStyle(marks[0]!)
    const around = getComputedStyle(subtitle)
    expect({ fontSize: mark.fontSize, lineHeight: mark.lineHeight }, '字号、行高跟着副标题').toEqual({ fontSize: around.fontSize, lineHeight: around.lineHeight })
    expect(mark.textDecorationLine, '与标题里的命中一样带下划线').toContain('underline')
  })
})

// 评审 M9：最近搜索的读写（存储抛异常的情形在上面「全站搜索」里已有用例）。
describe('最近搜索的存储读写', () => {
  const doc = (n: number): SearchDoc => ({ group: 'component', title: `组件${n}`, subtitle: `Comp${n}`, href: `/components/Comp${n}`, keywords: [`Comp${n}`] })
  const hrefs = (docs: SearchDoc[]) => docs.map((d) => d.href)

  it('同一条再选一次：移到最前面，不重复', () => {
    pushRecent(doc(1))
    pushRecent(doc(2))
    pushRecent(doc(3))
    const next = pushRecent(doc(1))
    expect(hrefs(next)).toEqual(['/components/Comp1', '/components/Comp3', '/components/Comp2'])
    expect(hrefs(readRecent())).toEqual(hrefs(next))
  })

  it(`最多保留 ${RECENT_LIMIT} 条，最新的在最前面`, () => {
    const total = RECENT_LIMIT + 3
    const expected = Array.from({ length: RECENT_LIMIT }, (_, i) => `/components/Comp${total - i}`)
    let returned: SearchDoc[] = []
    for (let i = 1; i <= total; i++) returned = pushRecent(doc(i))
    expect(hrefs(returned), 'pushRecent 返回的就是写进存储的那份').toEqual(expected)
    expect(hrefs(JSON.parse(window.localStorage.getItem(RECENT_STORAGE_KEY)!) as SearchDoc[]), '存储里也只留这几条').toEqual(expected)
    expect(hrefs(readRecent())).toEqual(expected)
  })

  it('存储里多于上限的合法条目：读出来也只取前几条', () => {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(Array.from({ length: RECENT_LIMIT + 4 }, (_, i) => doc(i + 1))))
    expect(hrefs(readRecent())).toEqual(Array.from({ length: RECENT_LIMIT }, (_, i) => `/components/Comp${i + 1}`))
  })

  it('存储里的 JSON 损坏：读出来是空，不抛错；下一次写入能恢复', () => {
    window.localStorage.setItem(RECENT_STORAGE_KEY, '{not json')
    expect(readRecent()).toEqual([])
    expect(hrefs(pushRecent(doc(1)))).toEqual(['/components/Comp1'])
    expect(hrefs(readRecent())).toEqual(['/components/Comp1'])
  })

  it('存储里是别的形状：不是数组读出空；数组里认不出的条目被丢掉，其余保留', () => {
    for (const shape of ['null', '"text"', '42', JSON.stringify({ href: '/x' })]) {
      window.localStorage.setItem(RECENT_STORAGE_KEY, shape)
      expect(readRecent(), shape).toEqual([])
    }
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify([doc(1), 42, null, { href: '/only-href' }, { ...doc(9), keywords: 'not-an-array' }, doc(2)]))
    expect(hrefs(readRecent())).toEqual(['/components/Comp1', '/components/Comp2'])
  })
})
