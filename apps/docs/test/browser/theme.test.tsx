// 深浅色切换控件（方案 §3.1、§4）：radiogroup 三选一，切换即时生效并记住选择；存储不可用时照常切换。
// 选择保存在 src/theme/theme-store.ts 的模块级内存单例里：切换控件重新挂载、同时挂着多个，本地存储不可用也不丢。
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { shadowTokens } from '../../src/data/tokens.js'
import { ThemeToggle } from '../../src/theme/ThemeToggle.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'

afterEach(() => {
  vi.restoreAllMocks()
  try {
    window.localStorage.removeItem(THEME_STORAGE_KEY)
  } catch {
    // 某个用例把 Storage 打成了抛异常，恢复 mock 之后这里已经正常
  }
  delete document.documentElement.dataset.theme
  // 当前选择存在模块级的内存单例里，同一个文件的用例之间会一直保留，必须清掉
  resetThemeStoreForTests()
})

/** 用一个临时元素量某个 docs-* 背景类的实际颜色 */
function backgroundOf(className: string): string {
  const probe = document.createElement('div')
  probe.className = className
  document.body.append(probe)
  const color = getComputedStyle(probe).backgroundColor
  probe.remove()
  return color
}

type Rgba = [number, number, number, number]

/** 计算样式里的 rgb() / rgba() 颜色，拆成 [r, g, b, a]（别的写法直接报错，免得算出 NaN 还通过） */
function parseRgba(css: string): Rgba {
  const match = css.match(/^rgba?\((.+)\)$/)
  if (!match) throw new Error(`认不出的颜色写法：${css}`)
  const [r, g, b, a = 1] = match[1]!.split(/[\s,/]+/).filter(Boolean).map(Number)
  return [r!, g!, b!, a]
}

/** 元素实际看到的底色：从它自己往上，把每一层半透明底色叠起来，直到遇到不透明的一层（一直没有就按浏览器默认的白色）。
 * 只比较计算出来的底色字符串不行：深色下容器是白 10%（rgba(255, 255, 255, 0.1)，叠在黑色页面底上是 #1A1A1A），选中项是不透明的 #1A1A1A，
 * 两个字符串不同，眼睛看到的却是同一个颜色 */
function effectiveBackground(element: Element): [number, number, number] {
  const layers: Rgba[] = []
  for (let current: Element | null = element; current; current = current.parentElement) {
    const color = parseRgba(getComputedStyle(current).backgroundColor)
    if (color[3] > 0) layers.push(color)
    if (color[3] === 1) break
  }
  let [r, g, b] = [255, 255, 255]
  for (const [lr, lg, lb, alpha] of layers.reverse()) {
    r = lr * alpha + r * (1 - alpha)
    g = lg * alpha + g * (1 - alpha)
    b = lb * alpha + b * (1 - alpha)
  }
  return [r, g, b]
}

/** WCAG 的对比度（1 到 21）：两个颜色的相对亮度之比 */
function contrastRatio(a: readonly number[], b: readonly number[]): number {
  const luminance = ([r, g, bl]: readonly number[]) => {
    const channel = (value: number) => {
      const v = value / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * channel(r!) + 0.7152 * channel(g!) + 0.0722 * channel(bl!)
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

/** 把系统配色固定成深色或浅色，不依赖跑测试的机器当前是什么配色 */
function stubSystemScheme(dark: boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: dark,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  )
}

/** 本地存储读、写都抛异常（隐私模式、站点数据被禁用） */
function breakLocalStorage(): void {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('denied')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('denied')
  })
}

describe('深浅色切换', () => {
  it('选「深色」：<html data-theme="dark">，docs-bg 变成深色取值，并记住选择；再选「浅色」恢复', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(backgroundOf('docs-bg')).toBe('rgb(0, 0, 0)')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    await screen.getByRole('radio', { name: '浅色' }).click()
    expect(document.documentElement.dataset.theme).toBe('light')
    // 浅色的页面底是 HeroUI 的浅灰 #F5F5F5（设计负责人 2026-09-30 决定 D1），原来是白色；深色的黑不变
    expect(backgroundOf('docs-bg')).toBe('rgb(245, 245, 245)')
  })

  it('方向键在三个选项之间移动并立即切换', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '浅色' }).click()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(screen.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
  })

  it('跟随系统：先选「浅色」，再点「跟随系统」，按系统配色（深色）解析', async () => {
    stubSystemScheme(true)
    const screen = await render(<ThemeToggle />)
    // 先离开默认的「跟随系统」：否则挂载时就已经是深色，后面的点击有没有生效都看不出来
    await screen.getByRole('radio', { name: '浅色' }).click()
    expect(document.documentElement.dataset.theme).toBe('light')

    await screen.getByRole('radio', { name: '跟随系统' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(screen.getByRole('radio', { name: '跟随系统' })).toHaveAttribute('aria-checked', 'true')
  })

  it('本地存储写入抛异常：照常切换', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('深色时 <html> 的 color-scheme 是 dark（滚动条、输入框清除按钮、下拉弹层跟着变深），换回浅色就不是', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(getComputedStyle(document.documentElement).colorScheme).toBe('dark')

    await screen.getByRole('radio', { name: '浅色' }).click()
    expect(getComputedStyle(document.documentElement).colorScheme).not.toBe('dark')
  })
})

// 图标分段控件（跟进计划 F2、R1；方案 §14 的实测：容器内边距 4、全圆角，切换项 26 × 26、内边距 6）：三项是太阳（浅色）、月亮（深色）、
// 显示器（跟随系统），和 HeroUI 一样只有图标；文字只作为可访问名称（aria-label）。radiogroup 语义、键盘行为不变（上面的用例照常守着）。
describe('图标分段控件', () => {
  it('三项都只有图标：没有可见文字，可访问名称是中文名（aria-label），不再带 title；仍是 radiogroup 里的 radio', async () => {
    const screen = await render(<ThemeToggle />)
    await expect.element(screen.getByRole('radiogroup', { name: '配色' })).toBeInTheDocument()
    const radios = [...document.querySelectorAll<HTMLElement>('[role="radio"]')]
    expect(radios.map((radio) => radio.getAttribute('aria-label'))).toEqual(['浅色', '深色', '跟随系统'])
    // F2 评审 M1：title 与 aria-label 一样，浏览器的无障碍树里每个 radio 会多出一个与名称相同的描述，读屏可能把名字读两遍；HeroUI 这三个按钮也只有 aria-label
    expect(radios.map((radio) => radio.getAttribute('title')), 'title 与 aria-label 重复，不要 title').toEqual([null, null, null])
    for (const radio of radios) {
      expect(radio.tagName, '仍是按钮').toBe('BUTTON')
      expect(radio.textContent, `「${radio.getAttribute('aria-label')}」没有可见文字`).toBe('')
      expect(radio.querySelector('svg'), `「${radio.getAttribute('aria-label')}」里有图标`).not.toBeNull()
    }
  })

  it('尺寸照 HeroUI 实测：容器内边距 4、全圆角，切换项 26 × 26、内边距 6，图标 14 × 14 在项的正中；三项拼起来 86 × 34', async () => {
    const screen = await render(<ThemeToggle />)
    const group = screen.getByRole('radiogroup', { name: '配色' }).element()
    const groupStyle = getComputedStyle(group)
    expect(groupStyle.paddingTop).toBe('4px')
    expect(groupStyle.paddingLeft).toBe('4px')
    const full = getComputedStyle(document.documentElement).getPropertyValue('--radius-full').trim()
    expect(groupStyle.borderTopLeftRadius, '容器是全圆角').toBe(full)
    const groupBox = group.getBoundingClientRect()
    expect({ width: groupBox.width, height: groupBox.height }, '3 × 26 加两侧内边距 4，高 26 加上下内边距 4').toEqual({ width: 86, height: 34 })

    for (const radio of group.querySelectorAll<HTMLElement>('[role="radio"]')) {
      const name = radio.getAttribute('aria-label')
      const box = radio.getBoundingClientRect()
      expect({ width: box.width, height: box.height }, `「${name}」是 26 × 26`).toEqual({ width: 26, height: 26 })
      const style = getComputedStyle(radio)
      expect(style.paddingTop, `「${name}」内边距`).toBe('6px')
      expect(style.paddingLeft).toBe('6px')
      expect(style.borderTopLeftRadius, `「${name}」是全圆角`).toBe(full)
      const icon = radio.querySelector('svg')!.getBoundingClientRect()
      expect({ width: icon.width, height: icon.height }, `「${name}」的图标 14 × 14`).toEqual({ width: 14, height: 14 })
      expect(icon.left + icon.width / 2, `「${name}」的图标水平居中`).toBe(box.left + box.width / 2)
      expect(icon.top + icon.height / 2, `「${name}」的图标垂直居中`).toBe(box.top + box.height / 2)
    }
  })

  it('选中项有底色（docs.color.segmented-selected）、文字色是正文色；未选中的没有底色；图标是实心的（HeroUI 把 lucide 图标填成 currentColor）', async () => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name: '深色' }).click()
    const dark = screen.getByRole('radio', { name: '深色' }).element()
    const light = screen.getByRole('radio', { name: '浅色' }).element()
    // 选中项的底色是专门登记的 docs.color.segmented-selected（F2 修复轮 1）：原来用 docs.color.surface，深色下与容器同为 #1A1A1A，看不出选中的是哪一项
    const selected = getComputedStyle(document.documentElement).getPropertyValue('--docs-color-segmented-selected').trim()
    expect(selected, '前提：变量有取值').not.toBe('')
    const probe = document.createElement('div')
    probe.style.backgroundColor = selected
    document.body.append(probe)
    const selectedColor = getComputedStyle(probe).backgroundColor
    probe.remove()
    expect(getComputedStyle(dark).backgroundColor, '选中项的底色').toBe(selectedColor)
    expect(getComputedStyle(light).backgroundColor, '未选中项没有底色').toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(dark).color, '选中项的图标色是正文色').not.toBe(getComputedStyle(light).color)
    // 未选中的图标是 docs.color.fg-nav（原始灰 #737373）：HeroUI 实测两个主题下未选中的切换项都是 #737373，选中项是正文色。预期值由设计变量说：
    // 用一个临时元素带上 var(--docs-color-fg-nav) / var(--docs-color-fg) 量出来
    const colorOfVar = (name: string) => {
      const measure = document.createElement('div')
      measure.style.color = `var(${name})`
      document.body.append(measure)
      const color = getComputedStyle(measure).color
      measure.remove()
      return color
    }
    expect(getComputedStyle(light).color, '未选中的图标用导航灰').toBe(colorOfVar('--docs-color-fg-nav'))
    expect(getComputedStyle(dark).color, '选中的图标用正文色').toBe(colorOfVar('--docs-color-fg'))
    for (const radio of [dark, light]) {
      const svg = radio.querySelector('svg')!
      expect(getComputedStyle(svg).fill, '图标填成当前文字色').toBe(getComputedStyle(radio).color)
    }
  })

  // F2 评审指出、修复轮 1 补上：原来选中项用 docs.color.surface、容器用 docs.color.surface-muted，深色下一个是不透明的 #1A1A1A，一个是白 10% 叠在黑底上，
  // 眼睛看到的是同一个颜色，深色下看不出选中的是哪一项（上面那条只比对变量，看不出这一点）。这里在浅色、深色两个主题下都比「实际看到的底色」：
  // 选中项对容器的对比度要达到 HeroUI 自己的水平（实测浅色选中 #F9F9F9 对容器 #EDEDEE，约 1.11；深色选中 #2C2C2C 对容器 #202023，约 1.17；
  // 页面底分别是 #F5F5F5、#060607），取 1.1 作下限。
  const HEROUI_MIN_CONTRAST = 1.1
  it.each([
    ['浅色', 'light'],
    ['深色', 'dark'],
  ] as const)('%s主题：选中项的底色与容器的底色看得出区别（对比度不低于 HeroUI 自己的水平）', async (name, theme) => {
    const screen = await render(<ThemeToggle />)
    await screen.getByRole('radio', { name }).click()
    expect(document.documentElement.dataset.theme, '前提：主题已切换').toBe(theme)
    const selected = screen.getByRole('radio', { name }).element()
    const container = screen.getByRole('radiogroup', { name: '配色' }).element()
    const selectedColor = effectiveBackground(selected)
    const containerColor = effectiveBackground(container)
    const ratio = contrastRatio(selectedColor, containerColor)
    expect(ratio, `选中项底色 rgb(${selectedColor.map(Math.round)}) 对容器底色 rgb(${containerColor.map(Math.round)}) 的对比度 ${ratio.toFixed(2)}，低于 ${HEROUI_MIN_CONTRAST}`).toBeGreaterThanOrEqual(HEROUI_MIN_CONTRAST)
  })
})

describe('深浅色选择在本地存储不可用时也不丢（切换控件重新挂载、换页都不丢）', () => {
  it('读、写都抛异常：选「深色」后卸载，再挂一个全新的切换控件，仍是深色', async () => {
    stubSystemScheme(false)
    breakLocalStorage()
    const first = await render(<ThemeToggle />)
    await first.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    await first.unmount()

    const second = await render(<ThemeToggle />)
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(second.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
  })

  it('读、写都抛异常：在首页选「深色」，点顶栏「设计变量」换页，仍是深色（外壳换页时不重新挂载，选择留在同一个切换控件里）', async () => {
    stubSystemScheme(false)
    breakLocalStorage()
    const screen = await render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    )
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')

    await screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '设计变量', exact: true }).click()
    await expect.element(screen.getByText(/^设计变量 ·/)).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(screen.getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
  })

  it('同时挂着两个切换控件：在一个里选择，另一个同步', async () => {
    const screen = await render(
      <>
        <div data-testid="toggle-a">
          <ThemeToggle />
        </div>
        <div data-testid="toggle-b">
          <ThemeToggle />
        </div>
      </>,
    )
    await screen.getByTestId('toggle-a').getByRole('radio', { name: '深色' }).click()
    await expect.element(screen.getByTestId('toggle-b').getByRole('radio', { name: '深色' })).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('深色外壳里的设计变量演示块不跟着变（方案 §4：演示块展示变量本身的取值）', () => {
  const WHITE = 'rgb(255, 255, 255)'

  /** 打开某个设计变量类别页，选「深色」，等懒加载的页面内容渲染出来 */
  async function renderCategoryInDark(category: string) {
    const screen = await render(
      <MemoryRouter initialEntries={[`/tokens/${category}`]}>
        <App />
      </MemoryRouter>,
    )
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    await expect.element(screen.getByText(/^设计变量 ·/)).toBeInTheDocument()
    return screen
  }

  it('阴影页：每个演示块和托着它的舞台在深色下都是白底（阴影向外投，要落在浅色底上才看得见）', async () => {
    await renderCategoryInDark('shadow')
    const swatches = [...document.querySelectorAll<HTMLElement>('[style*="box-shadow"]')]
    expect(swatches).toHaveLength(shadowTokens.length)
    for (const swatch of swatches) {
      expect(getComputedStyle(swatch).backgroundColor).toBe(WHITE)
      expect(getComputedStyle(swatch.parentElement!).backgroundColor).toBe(WHITE)
    }
  })

  it('圆角页：每个圆角演示块在深色下仍是白底', async () => {
    await renderCategoryInDark('radius')
    const tiles = [...document.querySelectorAll<HTMLElement>('[style*="border-radius"]')]
    expect(tiles.length).toBeGreaterThan(0)
    for (const tile of tiles) expect(getComputedStyle(tile).backgroundColor).toBe(WHITE)
  })

  it('组件值页：阴影类变量的演示块和舞台在深色下都是白底', async () => {
    await renderCategoryInDark('component')
    const swatches = [...document.querySelectorAll<HTMLElement>('[style*="box-shadow"]')]
    expect(swatches.length).toBeGreaterThan(0)
    for (const swatch of swatches) {
      expect(getComputedStyle(swatch).backgroundColor).toBe(WHITE)
      expect(getComputedStyle(swatch.parentElement!).backgroundColor).toBe(WHITE)
    }
  })
})
