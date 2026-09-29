// 外壳（方案 §3）：两行顶部栏、分栏目的左侧目录、本页目录、窄屏抽屉、锚点深链接。
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts, findContract } from '../../src/data/contracts.js'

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

// expect.poll 默认只等 1000ms，而图标 chunk、懒加载页面在开发服务器上首次加载（要转换一大串模块）经常超过它，
// 整个文档站套件并行跑时更明显。只放宽等待上限，断言不变。
const LAZY_WAIT = { timeout: 10_000 }

// 浏览器模式的默认视口只有 414 宽（窄屏：没有左侧目录与本页目录）。每条用例开始前都设成桌面宽度，
// 单独跑某一条（-t）也一样；要测窄屏的用例自己再改，afterEach 只是把改过的视口还原。
beforeEach(async () => {
  await page.viewport(1280, 960)
})

afterEach(async () => {
  await page.viewport(1280, 960)
})

describe('顶部栏', () => {
  it('站名、版本号与栏目标签；当前栏目带 aria-current', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('link', { name: /叮咚设计系统/ })).toHaveTextContent(/v\d+\.\d+\.\d+/)
    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '组件' })).toHaveAttribute('aria-current', 'page')
    await expect.element(tabs.getByRole('link', { name: '设计变量' })).not.toHaveAttribute('aria-current')
  })

  it('搜索框里的图标按需加载后出现', async () => {
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await expect.poll(() => trigger.element().querySelector('svg'), LAZY_WAIT).not.toBeNull()
  })
})

describe('左侧目录随栏目变化', () => {
  it('设计变量栏目只列类别', async () => {
    const screen = await renderAt('/tokens/color')
    const nav = screen.getByRole('navigation', { name: '设计变量目录' })
    await expect.element(nav.getByRole('link', { name: '颜色' })).toBeInTheDocument()
    expect(nav.element().textContent).not.toContain(findContract('Button')!.label)
  })

  it('组件栏目按 基础组件 / 业务组件 / 楼层 / 骨架 分组，草稿组件带「草稿」标记', async () => {
    const screen = await renderAt('/components/Button')
    const nav = screen.getByRole('navigation', { name: '组件目录' })
    // Button 现在是草稿组件，目录项里名称后面还跟着「草稿」小标记，可访问名称是「按钮 草稿」，不能按 exact 匹配「按钮」；
    // 也不能用子串匹配（「购物车按钮」也含「按钮」），所以锚定开头、允许带标记。
    const buttonName = new RegExp(`^${findContract('Button')!.label}(?:\\s*草稿)?$`)
    await expect.element(nav.getByRole('link', { name: buttonName })).toHaveAttribute('aria-current', 'page')
    const text = nav.element().textContent!
    for (const title of ['基础组件', '业务组件', '楼层', '骨架']) expect(text).toContain(title)
    const draft = allContracts.find((c) => c.status === 'draft')
    if (draft) {
      const link = nav.element().querySelector(`a[href="/components/${draft.name}"]`)!
      expect(link.textContent).toContain('草稿')
    }
  })

  it('首页没有左侧目录', async () => {
    const screen = await renderAt('/')
    await expect.element(screen.getByRole('heading', { level: 1, name: '叮咚设计系统' })).toBeInTheDocument()
    expect(document.querySelector('.docs-sidebar')).toBeNull()
  })
})

// 裁决 P19：单页栏目（覆盖率）没有左侧目录，窄屏也不出现「打开目录」按钮。
describe('单页栏目：覆盖率', () => {
  it('/coverage：覆盖率标签为当前项，没有左侧目录', async () => {
    const screen = await renderAt('/coverage')
    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '覆盖率' })).toHaveAttribute('aria-current', 'page')
    await expect.element(tabs.getByRole('link', { name: '组件' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('.docs-sidebar')).toBeNull()
  })

  it('窄屏下 /coverage 也没有「打开目录」按钮', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/coverage')
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '覆盖率' })).toHaveAttribute('aria-current', 'page')
    expect(document.querySelector('.docs-sidebar')).toBeNull()
    expect(document.querySelector('button[aria-label="打开目录"]')).toBeNull()
  })
})

// 裁决 P8：所有路由（含首页与未找到页）都用同一个 ShellRoute 包正文，路由切换时外壳不重新挂载——
// 顶部栏的搜索、深浅色切换与本页目录的监听不会因为从首页点到别的页面就中断。
describe('路由切换时外壳保持同一个实例', () => {
  it('从首页点「设计变量」，顶部栏还是原来那个 DOM 节点', async () => {
    const screen = await renderAt('/')
    const header = document.querySelector('.docs-header')
    expect(header).not.toBeNull()
    await screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '设计变量', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color')
    expect(document.querySelector('.docs-header')).toBe(header)
  })

  it('从未找到页点「组件」，顶部栏还是原来那个 DOM 节点', async () => {
    const screen = await renderAt('/no-such-page')
    await expect.element(screen.getByText('没有找到这个页面。')).toBeInTheDocument()
    const header = document.querySelector('.docs-header')
    expect(header).not.toBeNull()
    await screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '组件', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/')
    expect(document.querySelector('.docs-header')).toBe(header)
  })
})

describe('本页目录', () => {
  it('内容加载后列出二、三级标题，点击条目后它成为当前项', async () => {
    const screen = await renderAt('/components/Button')
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    await expect.poll(() => toc.element().querySelectorAll('a').length, LAZY_WAIT).toBeGreaterThan(2)
    const second = toc.element().querySelectorAll('a')[1] as HTMLAnchorElement
    await userEvent.click(second)
    await expect.poll(() => second.getAttribute('aria-current')).toBe('location')
  })
})

describe('锚点深链接', () => {
  it('打开 /tokens/color#token-color.text.primary：内容到齐后滚到那一行', async () => {
    await renderAt('/tokens/color#token-color.text.primary')
    await expect
      .poll(() => {
        const row = document.getElementById('token-color.text.primary')
        if (!row) return false
        const top = row.getBoundingClientRect().top
        return top >= 0 && top < window.innerHeight
      }, LAZY_WAIT)
      .toBe(true)
  })
})

describe('锚点解码失败', () => {
  it('地址的锚点里有孤立的百分号（手写地址，decodeURIComponent 会抛 URIError）：页面照常渲染，不崩溃', async () => {
    const screen = await renderAt('/tokens/color#100%')
    await expect.element(screen.getByRole('heading', { level: 1, name: /设计变量 · 颜色/ })).toBeInTheDocument()
    await expect.poll(() => document.getElementById('token-color.text.primary'), LAZY_WAIT).not.toBeNull()
    expect(document.querySelector('.docs-header')).not.toBeNull()
  })
})

// 整页随窗口滚动、左侧目录吸顶：用户常在页面中段点目录里的另一项，新页面要从顶部开始，不能停在旧页面的滚动位置上。
describe('换页回到顶部', () => {
  it('在很长的页面中段点左侧目录的另一项：新页面从顶部开始', async () => {
    const screen = await renderAt('/tokens/color')
    await expect.poll(() => document.getElementById('token-color.text.primary'), LAZY_WAIT).not.toBeNull()
    window.scrollTo(0, 1500)
    await expect.poll(() => window.scrollY, LAZY_WAIT).toBeGreaterThan(1000)
    await screen.getByRole('navigation', { name: '设计变量目录' }).getByRole('link', { name: '组件值', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/component')
    // 新页面（组件值：几十个分组）足够长，不会因为页面变短而被浏览器自己夹回顶部
    await expect.poll(() => document.documentElement.scrollHeight, LAZY_WAIT).toBeGreaterThan(window.innerHeight + 1500)
    expect(window.scrollY).toBe(0)
  })

  it('从别的页面点搜索结果跳到带锚点的地址：先回到顶部，再滚到那一行', async () => {
    const screen = await renderAt('/components/Button')
    await expect.poll(() => document.querySelector('[data-docs-article] h2'), LAZY_WAIT).not.toBeNull()
    window.scrollTo(0, 600)
    await userEvent.keyboard('{Control>}k{/Control}')
    await screen.getByRole('combobox').fill('color.text.primary')
    await expect.element(screen.getByRole('option').first()).toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color#token-color.text.primary')
    await expect
      .poll(() => {
        const row = document.getElementById('token-color.text.primary')
        if (!row) return false
        const top = row.getBoundingClientRect().top
        return top >= 0 && top < window.innerHeight
      }, LAZY_WAIT)
      .toBe(true)
  })
})

describe('窄屏', () => {
  it('左侧目录收进抽屉：点目录项后跳转并关闭，Esc 也能关闭', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/components/Button')
    expect(document.querySelector('.docs-sidebar')).toBeNull()
    await screen.getByRole('button', { name: '打开目录' }).click()
    const drawer = screen.getByRole('dialog', { name: '目录' })
    await expect.element(drawer).toBeInTheDocument()
    const target = allContracts.find((c) => c.status === 'stable' && c.layer === 'ui' && c.name !== 'Button')!
    await drawer.getByRole('link', { name: target.label, exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent(`/components/${target.name}`)
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()

    await screen.getByRole('button', { name: '打开目录' }).click()
    await expect.element(screen.getByRole('dialog', { name: '目录' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
  })

  it('宽度不到 1280 时不显示本页目录，左侧目录仍在', async () => {
    await page.viewport(1100, 800)
    await renderAt('/components/Button')
    await expect.poll(() => document.querySelector('[data-docs-article] h2'), LAZY_WAIT).not.toBeNull()
    expect(document.querySelector('nav[aria-label="本页目录"]')).toBeNull()
    expect(document.querySelector('.docs-sidebar')).not.toBeNull()
  })
})
