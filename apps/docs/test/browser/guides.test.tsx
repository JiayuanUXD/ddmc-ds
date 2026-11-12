// 指南栏目（方案 §7.2）：四篇都能打开，一级标题正确，二级标题进入本页目录；不存在的指南显示未找到。
// 第一个 describe 是简报的用例（两处调整：浏览器模式默认视口只有 414 宽、没有左侧目录与本页目录，用例开始前设成桌面宽度，
// 与别的浏览器测试文件一样；栏目标签的 aria-current 按裁决 P23 是 'true'，标签指向栏目入口页，不是「当前页面」）。
// 后面几个是补的：栏目标签顺序与左侧目录（裁决 P20）、不存在的指南外壳照常（评审重点 5）、指南正文进本页目录的方式、
// 切换指南不渲染旧正文与加载失败（裁决 P32，与组件页的评审 I4、M2 同一个问题）、指南正文的排版。
import type { ComponentType } from 'react'
import { MemoryRouter, Route, Routes, useNavigate, useParams } from 'react-router'
import type { NavigateFunction } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allGuides, loadGuide } from '../../src/data/guides.js'
import { GUIDE_ORDER } from '../../src/data/guides-order.js'
import { Shell } from '../../src/layout/Shell.js'
import { GuidePage } from '../../src/pages/guides/GuidePage.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

/** 拿到路由的 navigate：切换指南要「在页面之外」触发，和点左侧目录同一条路径 */
let navigateHandle: NavigateFunction | undefined
function NavigateProbe() {
  navigateHandle = useNavigate()
  return null
}

beforeEach(async () => {
  await page.viewport(1280, 960)
})

afterEach(async () => {
  vi.restoreAllMocks()
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
  resetThemeStoreForTests()
  await page.viewport(1280, 960)
})

const tocEntries = () => [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="本页目录"] a')].map((a) => ({ text: a.textContent ?? '', level: a.dataset.level }))
const articleHeadings = (selector: string) => [...document.querySelectorAll('[data-docs-article] ' + selector)].map((h) => h.textContent ?? '')

describe('指南', () => {
  it.each([
    ['getting-started', '快速上手'],
    ['tokens', '设计变量怎么用'],
    ['page-config', '写页面配置'],
  ])('%s：标题「%s」，本页目录列出二级标题', async (slug, title) => {
    const screen = await renderAt(`/guides/${slug}`)
    await expect.element(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    await expect.poll(() => document.querySelectorAll('nav[aria-label="本页目录"] a').length, LAZY_WAIT).toBeGreaterThan(1)
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '指南' })).toHaveAttribute('aria-current', 'true')
  })

  it('现有的 figma-writeback.md 原样进栏目', async () => {
    await renderAt('/guides/figma-writeback')
    await expect.poll(() => document.querySelector('[data-docs-article] h1')?.textContent ?? '', LAZY_WAIT).not.toBe('')
  })

  it('不存在的指南：显示未找到', async () => {
    const screen = await renderAt('/guides/not-exist')
    await expect.element(screen.getByText('未找到指南「not-exist」。')).toBeInTheDocument()
  })
})

describe('栏目标签与左侧目录', () => {
  // 裁决 P20：方案 §3.1 的标签顺序是 设计变量 / 组件 / 页面 / 指南 / 覆盖率，指南不在最后；
  // 设计说明 2026-11-10 在最前面加了「快速入门」作入口，其余顺序不变
  it('顶部栏的标签顺序：指南在页面之后、覆盖率之前；指南标签指向第一篇指南', async () => {
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    const tabs = [...document.querySelectorAll('header nav[aria-label="栏目"] a')]
    expect(tabs.map((a) => a.textContent)).toEqual(['快速入门', '设计变量', '组件', '页面', '指南', '覆盖率'])
    expect(tabs[4]!.getAttribute('href')).toBe('/guides/getting-started')
    expect(tabs.filter((a) => a.getAttribute('aria-current') === 'true').map((a) => a.textContent)).toEqual(['指南'])
  })

  it('左侧目录「指南」按指南顺序列出每篇的标题，当前篇是当前项；点另一篇进入它', async () => {
    const screen = await renderAt('/guides/getting-started')
    await expect.element(screen.getByRole('heading', { level: 1, name: '快速上手' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: '指南目录' })
    const links = [...nav.element().querySelectorAll('a')]
    expect(links.map((a) => a.getAttribute('href'))).toEqual(GUIDE_ORDER.map((slug) => `/guides/${slug}`))
    expect(links.map((a) => a.textContent)).toEqual(allGuides.map((g) => g.title))
    expect(links.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent)).toEqual(['快速上手'])

    await nav.getByRole('link', { name: '写页面配置' }).click()
    await expect.element(screen.getByRole('heading', { level: 1, name: '写页面配置' })).toBeInTheDocument()
    expect([...nav.element().querySelectorAll('a[aria-current="page"]')].map((a) => a.textContent)).toEqual(['写页面配置'])
  })

  it('每篇指南页面上的一级标题就是目录、搜索里用的标题（同一份来源：文件里第一个一级标题）', async () => {
    for (const guide of allGuides) {
      const screen = await renderAt(`/guides/${guide.slug}`)
      await expect.element(screen.getByRole('heading', { level: 1, name: guide.title, exact: true })).toBeInTheDocument()
      expect(articleHeadings('h1'), `${guide.slug} 正文里只有一个一级标题`).toEqual([guide.title])
      await screen.unmount()
    }
  })
})

// 评审重点 5：打开不存在的内容，显示「未找到」，外壳照常
describe('不存在的指南', () => {
  it('显示未找到，外壳照常：指南标签仍是当前栏目，左侧目录列出每篇指南、没有当前项，正文里没有指南内容；提示用文档站的正文样式', async () => {
    const screen = await renderAt('/guides/not-exist')
    await expect.element(screen.getByText('未找到指南「not-exist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '指南' })).toHaveAttribute('aria-current', 'true')

    const nav = screen.getByRole('navigation', { name: '指南目录' })
    expect([...nav.element().querySelectorAll('a')].map((a) => a.textContent)).toEqual(allGuides.map((g) => g.title))
    expect(nav.element().querySelector('[aria-current="page"]'), '没有哪一项是当前项').toBeNull()
    expect(document.querySelector('[data-docs-article] article'), '没有指南正文').toBeNull()
    expect(document.querySelector('nav[aria-label="本页目录"]'), '没有可列的标题，本页目录不出现').toBeNull()

    const message = screen.getByText('未找到指南「not-exist」。').element()
    const probe = document.createElement('p')
    probe.className = 'docs-text-body docs-fg-muted'
    document.body.append(probe)
    const expected = getComputedStyle(probe)
    const actual = getComputedStyle(message)
    expect([actual.fontSize, actual.fontWeight, actual.lineHeight, actual.color]).toEqual([expected.fontSize, expected.fontWeight, expected.lineHeight, expected.color])
    probe.remove()
  })

  it('列表里有、加载函数却找不到正文（返回 undefined）：同样显示未找到，不停在「加载中…」', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/guides/tokens']}>
        <Routes>
          <Route path="/guides/:slug" element={<GuidePage load={async () => undefined} />} />
        </Routes>
      </MemoryRouter>,
    )
    await expect.element(screen.getByText('未找到指南「tokens」。')).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('加载中…')
  })

  it('从一篇存在的指南换到不存在的地址：不再显示上一篇的正文', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/guides/tokens']}>
        <Routes>
          <Route path="/guides/:slug" element={<GuidePage />} />
        </Routes>
        <NavigateProbe />
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    navigateHandle!('/guides/not-exist')
    await expect.element(screen.getByText('未找到指南「not-exist」。')).toBeInTheDocument()
    expect(screen.container.querySelector('h1')).toBeNull()
  })
})

describe('指南正文进本页目录', () => {
  it('二、三级标题进目录，一级标题（文档标题）不进；目录条目与正文标题一一对应，级别对得上', async () => {
    const screen = await renderAt('/guides/page-config')
    await expect.element(screen.getByRole('heading', { level: 1, name: '写页面配置' })).toBeInTheDocument()
    await expect.poll(() => tocEntries().length, LAZY_WAIT).toBeGreaterThan(1)
    const headings = [...document.querySelectorAll('[data-docs-article] h2, [data-docs-article] h3')]
    expect(tocEntries()).toEqual(headings.map((h) => ({ text: h.textContent ?? '', level: h.tagName === 'H2' ? '2' : '3' })))
    expect(tocEntries().map((e) => e.text)).toEqual(expect.arrayContaining(['结构', '四种引用', '动作', '校验']))
    expect(tocEntries().map((e) => e.text)).not.toContain('写页面配置')
  })

  it('换一篇指南，本页目录跟着换成新指南的标题', async () => {
    const screen = await renderAt('/guides/getting-started')
    await expect.poll(() => tocEntries().map((e) => e.text), LAZY_WAIT).toContain('栏目')
    await screen.getByRole('navigation', { name: '指南目录' }).getByRole('link', { name: '设计变量怎么用' }).click()
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    await expect.poll(() => tocEntries().map((e) => e.text), LAZY_WAIT).toContain('四个级别')
    expect(tocEntries().map((e) => e.text)).not.toContain('栏目')
  })

  it('.md 指南（figma-writeback）的二、三级标题同样进目录', async () => {
    await renderAt('/guides/figma-writeback')
    await expect.poll(() => document.querySelector('[data-docs-article] h1')?.textContent ?? '').not.toBe('')
    await expect.poll(() => tocEntries().length, LAZY_WAIT).toBeGreaterThan(1)
    expect(tocEntries().map((e) => e.level)).toContain('3')
  })
})

// figma-writeback.md 是现成的 .md，原地不动：它的表格、验证清单（任务列表）要靠 remark-gfm 才认（scripts/docs-plugins.ts），
// 排版靠 prose.css。在真实浏览器里逐处看过：表格是表格，验证清单的复选框自己就是项目符号，不再叠一个圆点。
describe('现有的 figma-writeback.md 排版', () => {
  it('「四个文件各自是什么」是一张表：表头与四行，单元格带分隔线', async () => {
    const screen = await renderAt('/guides/figma-writeback')
    await expect.element(screen.getByRole('heading', { level: 1, name: 'Figma 变量回写操作说明' })).toBeInTheDocument()
    const table = document.querySelector('[data-docs-article] table')!
    expect(table, '正文里有表格').not.toBeNull()
    expect([...table.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['文件', '对应的变量级别', '能不能变成 Figma 变量'])
    expect(table.querySelectorAll('tbody tr')).toHaveLength(4)
    expect(document.querySelector('[data-docs-article]')!.textContent, '没有落成一行行带竖线的文字').not.toContain('|---|')
  })

  it('验证清单（任务列表）：每一项是一个复选框，没有圆点项目符号；普通列表照常有圆点', async () => {
    const screen = await renderAt('/guides/figma-writeback')
    await expect.element(screen.getByRole('heading', { level: 1, name: 'Figma 变量回写操作说明' })).toBeInTheDocument()
    const items = [...document.querySelectorAll<HTMLElement>('[data-docs-article] li.task-list-item')]
    expect(items, '验证清单四项').toHaveLength(4)
    for (const item of items) {
      expect(item.querySelector('input[type="checkbox"]'), item.textContent ?? '').not.toBeNull()
      expect(getComputedStyle(item).listStyleType, '复选框自己就是项目符号').toBe('none')
    }
    const plain = document.querySelector<HTMLElement>('[data-docs-article] li:not(.task-list-item)')!
    expect(getComputedStyle(plain).listStyleType).not.toBe('none')
  })
})

// 裁决 P32：与组件页评审 I4、M2 同样的处理
describe('切换指南', () => {
  /** 一篇「指南正文」：每次渲染都记下当时的地址参数与自己是谁——旧正文不该出现在新地址下，哪怕只是一次渲染、没画出来 */
  function guideBody(name: string, rendered: string[]): ComponentType {
    return function Body() {
      const { slug } = useParams()
      rendered.push(`${slug}:${name}`)
      return <h1>{name}</h1>
    }
  }

  function renderGuidePage(load: (slug: string) => Promise<ComponentType | undefined>) {
    return render(
      <MemoryRouter initialEntries={['/guides/getting-started']}>
        <Routes>
          <Route
            path="/guides/:slug"
            element={
              <Shell>
                <GuidePage load={load} />
              </Shell>
            }
          />
        </Routes>
        <NavigateProbe />
      </MemoryRouter>,
    )
  }

  it('从 A 换到 B：B 还在加载时显示「加载中…」，A 的正文一次都没有渲染在 B 的地址下', async () => {
    const rendered: string[] = []
    let resolveTokens: (component: ComponentType) => void = () => {}
    const bodies: Record<string, Promise<ComponentType>> = {
      'getting-started': Promise.resolve(guideBody('甲', rendered)),
      tokens: new Promise((resolve) => (resolveTokens = resolve)),
    }
    const screen = await renderGuidePage((slug) => bodies[slug]!)
    await expect.element(screen.getByRole('heading', { level: 1, name: '甲' })).toBeInTheDocument()

    navigateHandle!('/guides/tokens')
    await expect.element(screen.getByText('加载中…')).toBeInTheDocument()
    expect(document.querySelector('[data-docs-article] h1'), 'B 还没到，正文区里不能还是 A 的标题').toBeNull()

    resolveTokens(guideBody('乙', rendered))
    await expect.element(screen.getByRole('heading', { level: 1, name: '乙' })).toBeInTheDocument()
    expect(rendered, 'A 只在 A 的地址下渲染过，B 只在 B 的地址下渲染过').toEqual(expect.arrayContaining(['getting-started:甲', 'tokens:乙']))
    expect(rendered).not.toContain('tokens:甲')
    expect(rendered).not.toContain('getting-started:乙')
  })

  it('换回已经看过的那篇：同样先「加载中…」再显示，不拿上一篇顶着', async () => {
    const rendered: string[] = []
    const A = guideBody('甲', rendered)
    const B = guideBody('乙', rendered)
    const screen = await renderGuidePage(async (slug) => (slug === 'tokens' ? B : A))
    await expect.element(screen.getByRole('heading', { level: 1, name: '甲' })).toBeInTheDocument()
    navigateHandle!('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '乙' })).toBeInTheDocument()
    navigateHandle!('/guides/getting-started')
    await expect.element(screen.getByRole('heading', { level: 1, name: '甲' })).toBeInTheDocument()
    expect(rendered).not.toContain('tokens:甲')
    expect(rendered).not.toContain('getting-started:乙')
  })
})

describe('指南：加载失败', () => {
  function renderFailing(load: (slug: string) => Promise<ComponentType | undefined>) {
    return render(
      <MemoryRouter initialEntries={['/guides/tokens']}>
        <Routes>
          <Route
            path="/guides/:slug"
            element={
              <Shell>
                <GuidePage load={load} />
              </Shell>
            }
          />
        </Routes>
        <NavigateProbe />
      </MemoryRouter>,
    )
  }

  it('loadGuide 被拒绝（按需文件加载失败）：显示「加载失败」而不是停在「加载中…」，留下线索，外壳照常', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const load = vi.fn(() => Promise.reject(new Error('chunk load failed')))
    const screen = await renderFailing(load)
    await expect.element(screen.getByText(/加载失败/)).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('加载中…')
    expect(load).toHaveBeenCalledWith('tokens')
    expect(error).toHaveBeenCalled()
    await expect.element(screen.getByRole('alert')).toHaveTextContent('加载失败')
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '指南' })).toHaveAttribute('aria-current', 'true')
    await expect.element(screen.getByRole('navigation', { name: '指南目录' })).toBeInTheDocument()
  })

  it('换到另一篇后重新加载：失败的提示不带过去', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let fail = true
    const Body: ComponentType = () => <h1>甲</h1>
    const load = vi.fn(async () => {
      if (fail) throw new Error('chunk load failed')
      return Body
    })
    const screen = await renderFailing(load)
    await expect.element(screen.getByText(/加载失败/)).toBeInTheDocument()
    fail = false
    navigateHandle!('/guides/page-config')
    await expect.element(screen.getByRole('heading', { level: 1, name: '甲' })).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('加载失败')
  })

  it('换到另一篇，那一篇的加载还没回来：上一篇的失败提示也不带过去，显示「加载中…」', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let settle: (component: ComponentType) => void = () => {}
    const load = vi.fn((slug: string) => (slug === 'tokens' ? Promise.reject(new Error('chunk load failed')) : new Promise<ComponentType>((resolve) => (settle = resolve))))
    const screen = await renderFailing(load)
    await expect.element(screen.getByText(/加载失败/)).toBeInTheDocument()
    navigateHandle!('/guides/page-config')
    await expect.element(screen.getByText('加载中…')).toBeInTheDocument()
    expect(screen.container.textContent).not.toContain('加载失败')
    settle(() => <h1>丙</h1>)
    await expect.element(screen.getByRole('heading', { level: 1, name: '丙' })).toBeInTheDocument()
  })
})

describe('loadGuide（按需加载）', () => {
  it('每篇指南都加载得出一个组件；没有这篇就是 undefined', async () => {
    for (const guide of allGuides) expect(typeof (await loadGuide(guide.slug)), guide.slug).toBe('function')
    expect(await loadGuide('not-exist')).toBeUndefined()
  })
})

// 指南正文是 MDX 编译出来的普通元素，没有类名，靠 .docs-prose（styles/prose.css）排版：标题、列表、表格、行内与围栏代码、链接。
// 以下按浏览器里实际算出来的样式核对，预期值由类名说（docs-text-h1 等），不在测试里抄数值。
describe('指南正文的排版', () => {
  const fontOf = (element: Element) => {
    const style = getComputedStyle(element)
    return [style.fontFamily, style.fontSize, style.fontWeight, style.lineHeight]
  }
  const fontOfClass = (tag: string, className: string) => {
    const probe = document.createElement(tag)
    probe.className = className
    document.body.append(probe)
    const font = fontOf(probe)
    probe.remove()
    return font
  }

  it('一到三级标题用文档站的标题层级，正文用正文层级', async () => {
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    const article = document.querySelector('[data-docs-article] article')!
    expect(article.classList.contains('docs-prose')).toBe(true)
    expect(fontOf(article.querySelector('h1')!)).toEqual(fontOfClass('h1', 'docs-text-h1'))
    expect(fontOf(article.querySelector('h2')!)).toEqual(fontOfClass('h2', 'docs-text-h2'))
    expect(fontOf(article.querySelector('p')!)).toEqual(fontOfClass('p', 'docs-text-body'))
  })

  it('表格：全宽、有表头、单元格带分隔线；行内代码有底色；列表有项目符号', async () => {
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    const article = document.querySelector<HTMLElement>('[data-docs-article] article')!
    const table = article.querySelector('table')!
    expect(table.getBoundingClientRect().width).toBeGreaterThanOrEqual(article.getBoundingClientRect().width - 1)
    expect(article.querySelectorAll('table th').length).toBeGreaterThan(1)
    const cell = table.querySelector('td')!
    expect(parseFloat(getComputedStyle(cell).borderBottomWidth)).toBeGreaterThan(0)
    const inlineCode = article.querySelector('p code, li code, td code')!
    expect(getComputedStyle(inlineCode).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(article.querySelector('ul')!).listStyleType).toBe('disc')
  })

  it('围栏代码块（page-config 的 JSON 示例）：块级底色、可横向滚动，里面的 code 不再套行内代码的底色', async () => {
    const screen = await renderAt('/guides/page-config')
    await expect.element(screen.getByRole('heading', { level: 1, name: '写页面配置' })).toBeInTheDocument()
    const pre = document.querySelector<HTMLElement>('[data-docs-article] pre')!
    expect(getComputedStyle(pre).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
    expect(getComputedStyle(pre).overflowX).toBe('auto')
    expect(getComputedStyle(pre.querySelector('code')!).backgroundColor).toBe('rgba(0, 0, 0, 0)')
  })

  // 现有的四篇指南里还没有链接；往指南里写 [文字](地址) 时，编译出来就是普通的 <a>，靠 .docs-prose a 用强调色。这里往正文里放一个 <a> 来量
  it('链接用文档站的强调色（现有指南里没有链接，放一个进去量）', async () => {
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    const link = document.createElement('a')
    link.href = 'https://example.com'
    link.textContent = '示例链接'
    document.querySelector('[data-docs-article] article p')!.append(link)
    const accent = document.createElement('span')
    accent.className = 'docs-fg-accent'
    document.body.append(accent)
    expect(getComputedStyle(link).color).toBe(getComputedStyle(accent).color)
    expect(getComputedStyle(link).color, '不是正文的颜色').not.toBe(getComputedStyle(document.querySelector('[data-docs-article] article p')!).color)
    accent.remove()
  })

  // 指南的排版全用 docs-* 变量（prose.css）：切到深色，标题、正文、行内代码的底色、表格分隔线都跟着变，取值就是文档站深色的配色
  it('深色外壳里，标题、正文、行内代码底色、表格分隔线都跟着文档站配色变深（不是写死的浅色）', async () => {
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    const article = document.querySelector<HTMLElement>('[data-docs-article] article')!
    const measure = () => ({
      heading: getComputedStyle(article.querySelector('h1')!).color,
      body: getComputedStyle(article.querySelector('p')!).color,
      codeBackground: getComputedStyle(article.querySelector('td code')!).backgroundColor,
      rule: getComputedStyle(article.querySelector('td')!).borderBottomColor,
    })
    /** 用一个临时元素量某个 docs-* 类的实际配色（文字色、底色、边框色） */
    const probe = (className: string) => {
      const element = document.createElement('div')
      element.className = className
      document.body.append(element)
      const style = getComputedStyle(element)
      const result = { color: style.color, backgroundColor: style.backgroundColor, borderColor: style.borderBottomColor }
      element.remove()
      return result
    }

    const light = measure()
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    const dark = measure()
    expect(dark.heading).toBe(probe('docs-fg').color)
    expect(dark.body).toBe(probe('docs-fg-muted').color)
    expect(dark.codeBackground).toBe(probe('docs-bg-muted').backgroundColor)
    expect(dark.rule).toBe(probe('docs-border').borderColor)
    for (const key of ['heading', 'body', 'codeBackground', 'rule'] as const) expect(dark[key], `${key} 深色与浅色不同`).not.toBe(light[key])
  })
})
