// 外壳（方案 §3）：两行顶部栏、分栏目的左侧目录、本页目录、窄屏抽屉、锚点深链接。
import { useLayoutEffect } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import type { NavigateFunction } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import indexHtml from '../../index.html?raw'
import { App } from '../../src/App.js'
import { allContracts, findContract } from '../../src/data/contracts.js'
import { allGuides } from '../../src/data/guides.js'
import { allStart } from '../../src/data/start.js'
import { FIGMA_UI_KITS_URL } from '../../src/data/start-order.js'
import { TOKEN_CATEGORY_LABELS } from '../../src/data/token-categories.js'
import { lockPageScroll } from '../../src/layout/Drawer.js'
import { Sidebar } from '../../src/layout/Sidebar.js'
import { collectTocItems, Toc } from '../../src/layout/Toc.js'
import { LAZY_WAIT } from './lazy-wait.js'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

/** 拿到路由的 navigate：有些跳转要「在页面之外」触发——前进/后退、再跳一次同一个地址 */
let navigateHandle: NavigateFunction | undefined
function NavigateProbe() {
  navigateHandle = useNavigate()
  return null
}

/** 每次换页的提交里，在 layout 阶段记下当时的滚动位置。它渲染在 <App /> 后面：同一次提交里 layout effect 按
 * 「子先于父、同级按顺序」执行，所以这里读到的是外壳自己的 layout effect 跑完之后的滚动位置——外壳的回到顶部
 * 要是写成了 passive effect（绘制之后才执行），这里读到的还是旧页面的位置。 */
const layoutScrollLog: { pathname: string; y: number }[] = []
function LayoutScrollProbe() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    layoutScrollLog.push({ pathname, y: window.scrollY })
  }, [pathname])
  return null
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <LocationProbe />
      <NavigateProbe />
      <LayoutScrollProbe />
    </MemoryRouter>,
  )
}

/** 等两帧：本页目录用 requestAnimationFrame 合并 DOM 变化，断言「没有出现」之前要让它有机会出现 */
const twoFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

/** 那一行的顶边在吸顶的顶部栏下沿或更靠下、并且在视口内：被顶部栏盖住的不算「滚到了」 */
function rowVisibleBelowHeader(id: string): boolean {
  const row = document.getElementById(id)
  const header = document.querySelector('.docs-header')
  if (!row || !header) return false
  const top = row.getBoundingClientRect().top
  return top >= header.getBoundingClientRect().bottom - 1 && top < window.innerHeight
}

/** 不看预览的用例用它：IntersectionObserver 永远不报「进入视口」，示例预览的 iframe 不挂载（预览槽照样占着设备宽度，layout.screen.width）。
 * 每个预览都是一整个预览应用，不需要它的用例不去加载，免得拖慢整个套件 */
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

// 浏览器模式的默认视口只有 414 宽（窄屏：没有左侧目录与本页目录）。每条用例开始前都设成桌面宽度，
// 单独跑某一条（-t）也一样；要测窄屏的用例自己再改，afterEach 只是把改过的视口还原。
beforeEach(async () => {
  await page.viewport(1280, 960)
  layoutScrollLog.length = 0
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await page.viewport(1280, 960)
})

describe('顶部栏', () => {
  it('站名、版本号与栏目标签；当前栏目带 aria-current', async () => {
    const screen = await renderAt('/components/Button')
    await expect.element(screen.getByRole('link', { name: /叮咚设计系统/ })).toHaveTextContent(/v\d+\.\d+\.\d+/)
    const tabs = screen.getByRole('navigation', { name: '栏目' })
    // 栏目标签指向各栏目的入口页，不是「当前页面」本身：用 aria-current="true"（当前栏目），不用 "page"（评审 M9，裁决 P23）
    await expect.element(tabs.getByRole('link', { name: '组件' })).toHaveAttribute('aria-current', 'true')
    await expect.element(tabs.getByRole('link', { name: '设计变量' })).not.toHaveAttribute('aria-current')
  })

  it('搜索框里的图标按需加载后出现', async () => {
    const screen = await renderAt('/tokens/color')
    const trigger = screen.getByRole('button', { name: /搜索/ })
    await expect.poll(() => trigger.element().querySelector('svg'), LAZY_WAIT).not.toBeNull()
  })

  // 评审 M7：底边的分隔线不能再给顶部栏多加 1px 高度——吸顶的左侧目录、本页目录与锚点的 scroll-margin-top 都按登记的
  // --docs-top-nav-height 算，顶部栏比它高，三处都会被盖住一像素。
  it('顶部栏的高度就是登记的 --docs-top-nav-height，左侧目录紧接在它下面', async () => {
    await renderAt('/components/Button')
    const header = document.querySelector('.docs-header')!
    const registered = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--docs-top-nav-height'))
    expect(registered, '前提：变量有取值').toBeGreaterThan(0)
    expect(header.getBoundingClientRect().height).toBe(registered)
    expect(document.querySelector('.docs-sidebar')!.getBoundingClientRect().top).toBe(header.getBoundingClientRect().bottom)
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

  // 设计负责人 2026-11-10：首页默认显示「简介」。原来 `/` 是一页写着栏目名的首页，现在直接跳到快速入门的第一篇
  it('首页 / 默认显示「简介」：跳到 /start/introduction，「快速入门」是当前栏目，目录里「简介」是当前项', async () => {
    const screen = await renderAt('/')
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/start\/introduction$/)
    await expect.element(screen.getByRole('heading', { level: 1, name: '简介' }), LAZY_WAIT).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '快速入门' })).toHaveAttribute('aria-current', 'true')
    await expect.element(screen.getByRole('navigation', { name: '快速入门目录' }).getByRole('link', { name: '简介' })).toHaveAttribute('aria-current', 'page')
    await expect.poll(() => document.title).toBe('简介 · 快速入门 · 叮咚设计系统')
  })

  it('未找到页不属于任何栏目，没有左侧目录', async () => {
    const screen = await renderAt('/no-such-page')
    await expect.element(screen.getByText('没有找到这个页面。')).toBeInTheDocument()
    expect(document.querySelector('.docs-sidebar')).toBeNull()
  })
})

// 裁决 P19：单页栏目（覆盖率）没有左侧目录，窄屏也不出现「打开目录」按钮。
describe('单页栏目：覆盖率', () => {
  it('/coverage：覆盖率标签为当前项，没有左侧目录', async () => {
    const screen = await renderAt('/coverage')
    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '覆盖率' })).toHaveAttribute('aria-current', 'true')
    await expect.element(tabs.getByRole('link', { name: '组件' })).not.toHaveAttribute('aria-current')
    expect(document.querySelector('.docs-sidebar')).toBeNull()
  })

  it('窄屏下 /coverage 也没有「打开目录」按钮', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/coverage')
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '覆盖率' })).toHaveAttribute('aria-current', 'true')
    expect(document.querySelector('.docs-sidebar')).toBeNull()
    expect(document.querySelector('button[aria-label="打开目录"]')).toBeNull()
  })

  // 评审 M13：不能只靠 Shell 拦着——Sidebar 自己也不给单页栏目画目录（否则挂到 /coverage 会出一个空的「覆盖率目录」导航）
  it('Sidebar 自己也不给单页栏目（sidebar: false）画目录', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/coverage']}>
        <Sidebar />
      </MemoryRouter>,
    )
    expect(screen.container.querySelector('nav')).toBeNull()
  })
})

// 裁决 P8：所有路由（含首页与未找到页）都用同一个 ShellRoute 包正文，路由切换时外壳不重新挂载——
// 顶部栏的搜索、深浅色切换与本页目录的监听不会因为从一页点到别的页面就中断。
describe('路由切换时外壳保持同一个实例', () => {
  // 首页 / 现在是跳到「简介」的入口（2026-11-10），所以这一条从「简介」出发
  it('从快速入门的「简介」点「设计变量」，顶部栏还是原来那个 DOM 节点', async () => {
    const screen = await renderAt('/start/introduction')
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
    // 「组件」标签现在指向总览页 /components（以前是第一个组件的详情页 /components/<名>）；换页后外壳仍是同一个实例才是这条断言的对象
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/components$/)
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

  // 评审 M4：后到的内容如果在已经补过 id 的标题前面插入无 id 的标题，不能补出重复的 id——重复的 id 会让锚点指错标题，
  // 也会让本页目录出现重复的 React key。
  // 跟进计划 F4（裁定 3）起补的 id 不再是位置序号 toc-<序号>，而是按标题文字算的 slug（与指南构建期同一个函数，重名加 -2、-3），
  // 第一条断言的对象从 toc-0、toc-1 改成按文字算出的「甲」「乙」；后插进来的同名标题「甲」补成「甲-2」。
  it('collectTocItems：后到的无 id 标题插在已补过 id 的标题前面，不会补出重复的 id', () => {
    const root = document.createElement('div')
    root.innerHTML = '<h2>甲</h2><h3>乙</h3>'
    document.body.append(root)
    try {
      expect(collectTocItems(root).map((item) => item.id), '第一次：按标题文字补 slug').toEqual(['甲', '乙'])
      root.insertAdjacentHTML('afterbegin', '<h2>新</h2><h2>甲</h2>')
      const items = collectTocItems(root)
      expect(items.map((item) => item.text)).toEqual(['新', '甲', '甲', '乙'])
      expect(items.map((item) => item.id), '已补过的不变，后来的同名标题加序号').toEqual(['新', '甲-2', '甲', '乙'])
      const ids = items.map((item) => item.id)
      expect(new Set(ids).size, `id 不能重复：${ids.join('、')}`).toBe(ids.length)
      for (const id of ids) expect(document.querySelectorAll(`[id="${id}"]`).length, `页面里只能有一个 id="${id}"`).toBe(1)
    } finally {
      root.remove()
    }
  })

  // 评审 M5：页面不能滚动时「已经在底部」恒成立，最后一项会被高亮；应该高亮第一项。
  it('页面比视口矮、不能滚动：高亮第一项，不是最后一项', async () => {
    // 顶上的占位相当于真实页面里吸顶的顶部栏与正文的内边距：标题都在顶部栏下沿（本页目录用它判断「已经滚过」）之下
    const screen = await render(
      <>
        <div style={{ height: 160 }} aria-hidden="true" />
        <main data-docs-article>
          <h2>第一节</h2>
          <p>很短的内容</p>
          <h2>第二节</h2>
          <p>也很短</p>
        </main>
        <Toc />
      </>,
    )
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    expect(document.documentElement.scrollHeight, '前提：页面确实不能滚动').toBeLessThanOrEqual(window.innerHeight)
    await expect.poll(() => toc.element().querySelector('a[aria-current="location"]')?.textContent).toBe('第一节')
  })

  // 最终评审 S3：组件页的本页目录很长，比视口还高；滚动正文时当前项会走到目录的可见区之外（1440×900 的 Button 页上，
  // 「API 参考」「设计变量」高亮时在屏幕外）。目录要跟着滚，让当前项看得见——只滚目录自己（改它的 scrollTop），
  // 不用 scrollIntoView：那会连带滚动整个窗口。
  it('目录比视口高：滚到页面底部，目录自己滚到能看见当前项；窗口的滚动位置不被带着动；回到顶部，目录也回到顶部', async () => {
    withoutPreviewFrames()
    await page.viewport(1280, 600) // 本页目录在（≥ 1280），高度只有 600 - 100
    const screen = await renderAt('/components/Button')
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    const nav = toc.element() as HTMLElement
    await expect.poll(() => nav.querySelector('a[href="#tokens"]'), LAZY_WAIT).not.toBeNull()
    await twoFrames()
    expect(nav.scrollHeight, '前提：本页目录比它的可见区高，自己能滚').toBeGreaterThan(nav.clientHeight)
    expect(nav.scrollTop).toBe(0)
    const current = () => nav.querySelector<HTMLElement>('a[aria-current="location"]')
    const currentVisible = () => {
      const link = current()?.getBoundingClientRect()
      const box = nav.getBoundingClientRect()
      return link !== undefined && link.top >= box.top - 1 && link.bottom <= box.bottom + 1
    }

    window.scrollTo(0, document.documentElement.scrollHeight)
    await expect.poll(() => current()?.getAttribute('href'), LAZY_WAIT).toBe('#tokens')
    const windowY = window.scrollY
    await expect.poll(currentVisible).toBe(true)
    expect(nav.scrollTop, '目录自己滚动了').toBeGreaterThan(0)
    expect(window.scrollY, '窗口没有被目录带着动').toBe(windowY)

    window.scrollTo(0, 0)
    await expect.poll(() => current()?.getAttribute('href')).toBe(nav.querySelector('a')!.getAttribute('href'))
    await expect.poll(() => nav.scrollTop, { message: '回到第一项时目录回到顶部，「本页目录」标题也露出来' }).toBe(0)
  })

  // 评审 M13：正文里别的东西在变（标题没变）时，本页目录不该每次都换一个新数组——那会让滚动监听每次都重新订阅、
  // 每个标题的位置每次都重新量一遍。
  it('正文变了但标题没变：本页目录不重新订阅滚动', async () => {
    const screen = await render(
      <>
        <main data-docs-article>
          <h2>第一节</h2>
          <p data-testid="counter">0</p>
          <h2>第二节</h2>
        </main>
        <Toc />
      </>,
    )
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
    await twoFrames()
    const spy = vi.spyOn(window, 'addEventListener')
    try {
      const counter = document.querySelector('[data-testid="counter"]')!
      for (let i = 1; i <= 3; i++) {
        counter.textContent = String(i)
        await twoFrames()
      }
      const scrollSubscriptions = spy.mock.calls.filter(([type]) => type === 'scroll').length
      expect(scrollSubscriptions, '标题没变，不该重新订阅滚动').toBe(0)
    } finally {
      spy.mockRestore()
    }
  })
})

describe('锚点深链接', () => {
  it('打开 /tokens/color#token-color.text.primary：内容到齐后滚到那一行', async () => {
    await renderAt('/tokens/color#token-color.text.primary')
    // 不能只要求「在视口里」：被吸顶的顶部栏盖住的那一行也在视口里。要求顶边不高于顶部栏下沿（评审 M6）
    await expect.poll(() => rowVisibleBelowHeader('token-color.text.primary'), LAZY_WAIT).toBe(true)
  })

  // 评审 M2：再次跳到同一个地址（路径、锚点都没变），比如在 ⌘K 里又选了同一个变量——要重新滚过去。
  it('滚走以后再跳一次同一个地址：重新滚到那一行', async () => {
    await renderAt('/tokens/color#token-color.text.primary')
    await expect.poll(() => rowVisibleBelowHeader('token-color.text.primary'), LAZY_WAIT).toBe(true)
    window.scrollTo(0, 0)
    await expect.poll(() => rowVisibleBelowHeader('token-color.text.primary')).toBe(false)
    navigateHandle!('/tokens/color#token-color.text.primary')
    await expect.poll(() => rowVisibleBelowHeader('token-color.text.primary'), LAZY_WAIT).toBe(true)
  })

  // 评审 M4：锚点指向的元素早就在页面里，只是 id 是后来才补上的（属性变化，不是节点增删）——补上以后也要滚过去。
  it('id 是后来才补上的：补上以后也滚到那个元素', async () => {
    await renderAt('/tokens/color#late-id-target')
    await expect.poll(() => document.getElementById('token-color.member.text'), LAZY_WAIT).not.toBeNull()
    expect(rowVisibleBelowHeader('token-color.member.text'), '前提：这一行一开始不在视口里').toBe(false)
    document.getElementById('token-color.member.text')!.id = 'late-id-target'
    await expect.poll(() => rowVisibleBelowHeader('late-id-target'), LAZY_WAIT).toBe(true)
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
    // 目标原来是「组件值」页（2026-10-09 舍弃），换成同样很长的「文字」页（语义文字样式阶梯 + 原始值一节）
    await screen.getByRole('navigation', { name: '设计变量目录' }).getByRole('link', { name: '文字', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/typography')
    // 新页面足够长，不会因为页面变短而被浏览器自己夹回顶部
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
    await expect.poll(() => rowVisibleBelowHeader('token-color.text.primary'), LAZY_WAIT).toBe(true)
  })

  // 评审 M3(b)：回到顶部要在浏览器绘制新页面之前完成，不能有一帧停在旧页面的滚动位置上（router 用 startTransition 提交，
  // passive effect 可能在绘制之后才执行）。
  it('回到顶部在提交的 layout 阶段完成，不是绘制之后', async () => {
    const screen = await renderAt('/tokens/color')
    await expect.poll(() => document.getElementById('token-color.text.primary'), LAZY_WAIT).not.toBeNull()
    window.scrollTo(0, 1500)
    await expect.poll(() => window.scrollY, LAZY_WAIT).toBeGreaterThan(1000)
    layoutScrollLog.length = 0
    await screen.getByRole('navigation', { name: '设计变量目录' }).getByRole('link', { name: '文字', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/typography')
    const entry = layoutScrollLog.find((e) => e.pathname === '/tokens/typography')
    expect(entry, 'LayoutScrollProbe 应该记到这次换页').toBeDefined()
    expect(entry!.y, '外壳的 layout effect 跑完时就该已经在顶部').toBe(0)
  })

  // 评审 M3(a)：前进/后退（POP）时滚动位置交给浏览器还原，外壳不强制回到顶部。MemoryRouter 里没有浏览器的滚动还原，
  // 能测到的是「外壳没有去动它」：在后退之前滚到 1200，后退之后仍是 1200。
  it('后退（POP）时不强制回到顶部', async () => {
    const screen = await renderAt('/tokens/color')
    await expect.poll(() => document.getElementById('token-color.text.primary'), LAZY_WAIT).not.toBeNull()
    await screen.getByRole('navigation', { name: '设计变量目录' }).getByRole('link', { name: '文字', exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/typography')
    await expect.poll(() => document.documentElement.scrollHeight, LAZY_WAIT).toBeGreaterThan(window.innerHeight + 1500)
    window.scrollTo(0, 1200)
    await expect.poll(() => window.scrollY).toBe(1200)
    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/color')
    await expect.poll(() => document.getElementById('token-color.text.primary'), LAZY_WAIT).not.toBeNull()
    await twoFrames()
    expect(window.scrollY, '后退不由外壳改滚动位置').toBe(1200)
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
    expect(document.documentElement.style.overflow, '抽屉开着，页面的滚动被锁住').toBe('hidden')
    await drawer.getByRole('link', { name: target.label, exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent(`/components/${target.name}`)
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow, '点目录项跳转、抽屉关掉以后锁解开').toBe('')

    await screen.getByRole('button', { name: '打开目录' }).click()
    await expect.element(screen.getByRole('dialog', { name: '目录' })).toBeInTheDocument()
    expect(document.documentElement.style.overflow, '再打开又锁住').toBe('hidden')
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow, 'Esc 关掉以后锁解开').toBe('')
  })

  it('宽度不到 1280 时不显示本页目录，左侧目录仍在', async () => {
    await page.viewport(1100, 800)
    await renderAt('/components/Button')
    await expect.poll(() => document.querySelector('[data-docs-article] h2'), LAZY_WAIT).not.toBeNull()
    // 本页目录靠 requestAnimationFrame 合并 DOM 变化：等两帧，它真有的话这时候已经渲染出来了（评审 M6）
    await twoFrames()
    expect(document.querySelector('nav[aria-label="本页目录"]')).toBeNull()
    expect(document.querySelector('.docs-sidebar')).not.toBeNull()
  })

  // 评审 M1：抽屉开着时把视口拉宽（旋转平板、拖动窗口），抽屉收起、左侧目录直接显示；再缩窄时抽屉不能自己重新打开。
  it('打开抽屉后把视口拉宽再缩回来：抽屉不会自己重新打开', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/components/Button')
    await screen.getByRole('button', { name: '打开目录' }).click()
    await expect.element(screen.getByRole('dialog', { name: '目录' })).toBeInTheDocument()

    await page.viewport(1100, 800)
    await expect.poll(() => document.querySelector('.docs-sidebar')).not.toBeNull()
    await page.viewport(900, 800)
    await expect.poll(() => document.querySelector('.docs-sidebar')).toBeNull()
    await expect.poll(() => document.querySelector('button[aria-label="打开目录"]')).not.toBeNull()
    await twoFrames()
    expect(document.querySelector('[aria-label="目录"]'), '缩回窄屏后抽屉不该自己打开').toBeNull()
  })
})

// 评审 I1（裁决 P23）：抽屉是窄屏下唯一的站内导航，要真的是模态——原生 <dialog> + showModal()，与搜索弹窗同一套做法：
// 背景整体惰性（Tab 出不去、读屏只看得到抽屉）、Esc 交给最上层的对话框、关闭后焦点回到打开它的按钮。
describe('窄屏抽屉是原生模态对话框', () => {
  async function openDrawerByKeyboard(path = '/components/Button') {
    await page.viewport(900, 800)
    const screen = await renderAt(path)
    const opener = screen.getByRole('button', { name: '打开目录' })
    await expect.element(opener).toBeInTheDocument()
    opener.element().focus()
    await userEvent.keyboard('{Enter}')
    const drawer = screen.getByRole('dialog', { name: '目录' })
    await expect.element(drawer).toBeInTheDocument()
    expect(document.documentElement.style.overflow, '抽屉一打开，底下页面的滚动就被锁住（遗留问题 L10）').toBe('hidden')
    return { screen, opener, drawer }
  }

  it('打开按钮标明它会弹出对话框，并随抽屉开合更新 aria-expanded', async () => {
    const { screen, opener } = await openDrawerByKeyboard()
    await expect.element(opener).toHaveAttribute('aria-haspopup', 'dialog')
    await expect.element(opener).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard('{Escape}')
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
    await expect.element(opener).toHaveAttribute('aria-expanded', 'false')
  })

  it('键盘打开：焦点先落在目录里的当前项；Esc 关闭后焦点回到「打开目录」按钮', async () => {
    const { drawer, opener } = await openDrawerByKeyboard('/components/Button')
    const dialog = drawer.element() as HTMLDialogElement
    expect(dialog.tagName, '抽屉是原生 <dialog>').toBe('DIALOG')
    expect(dialog.open).toBe(true)
    const current = dialog.querySelector('a[aria-current="page"]')
    expect(current, '前提：目录里有当前项').not.toBeNull()
    await expect.poll(() => document.activeElement === current).toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.element(drawer).not.toBeInTheDocument()
    await expect.poll(() => document.activeElement === opener.element()).toBe(true)
  })

  it('目录里没有当前项（未找到的组件）：焦点落在第一个目录链接', async () => {
    const { drawer } = await openDrawerByKeyboard('/components/NoSuchThing')
    const dialog = drawer.element()
    expect(dialog.querySelector('a[aria-current="page"]'), '前提：没有当前项').toBeNull()
    await expect.poll(() => document.activeElement === dialog.querySelector('a')).toBe(true)
  })

  it('面板里有可见的「关闭目录」按钮：点它关闭，焦点回到「打开目录」按钮', async () => {
    const { drawer, opener } = await openDrawerByKeyboard()
    await drawer.getByRole('button', { name: '关闭目录' }).click()
    await expect.element(drawer).not.toBeInTheDocument()
    await expect.poll(() => document.activeElement === opener.element()).toBe(true)
  })

  it('点目录项跳转后抽屉关闭，焦点也回到「打开目录」按钮', async () => {
    const { screen, opener, drawer } = await openDrawerByKeyboard('/components/Button')
    const target = allContracts.find((c) => c.status === 'stable' && c.layer === 'ui' && c.name !== 'Button')!
    await drawer.getByRole('link', { name: target.label, exact: true }).click()
    await expect.element(screen.getByTestId('location')).toHaveTextContent(`/components/${target.name}`)
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
    await expect.poll(() => document.activeElement === opener.element()).toBe(true)
    expect(document.documentElement.style.overflow, '换页把抽屉收起以后，页面的滚动解锁').toBe('')
  })

  it('点遮罩关闭；点抽屉里面（包括目录下面的空白处）不关', async () => {
    // 设计变量栏目的目录只有十几项，比窗口矮：目录下面有一片空白，点在那里也不该关（那片空白是里面那一层的，铺满整个抽屉；
    // 点在 <dialog> 元素本身上的点击要看指针落点才知道是不是遮罩，见下一条）
    const { screen, drawer } = await openDrawerByKeyboard('/tokens/color')
    await drawer.getByText('设计变量', { exact: true }).click()
    expect(document.querySelector('[aria-label="目录"]'), '点抽屉里的分组标题不该关').not.toBeNull()
    await userEvent.click(drawer, { position: { x: 100, y: 780 } })
    expect(document.querySelector('[aria-label="目录"]'), '点抽屉里目录下面的空白处不该关').not.toBeNull()
    expect(document.documentElement.style.overflow, '没关，锁还在').toBe('hidden')
    // 遮罩铺满整个视口；抽屉靠左，点在它右边缘外面 8 像素
    const width = drawer.element().getBoundingClientRect().width
    await userEvent.click(drawer, { position: { x: width + 8, y: 8 } })
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow, '点遮罩关掉以后锁解开').toBe('')
  })

  // F1 修复轮 1 复审：抽屉右边那条 1px 的边框（docs.color.border）画在 <dialog> 元素自己身上，不在里面那层上，点在边框上事件的目标就是
  // <dialog> 本身，与点遮罩没有区别。所以不能光看「目标是 <dialog>」就当成点遮罩，还要看指针落点在不在抽屉的盒子外面。
  it('点抽屉右边缘的 1px 边框不关（边框是抽屉盒子的一部分）；点紧挨着边框外面的遮罩才关', async () => {
    const { screen, drawer } = await openDrawerByKeyboard('/tokens/color')
    const dialog = drawer.element() as HTMLDialogElement
    const { width, height } = dialog.getBoundingClientRect()
    const borderWidth = parseFloat(getComputedStyle(dialog).borderRightWidth)
    expect(borderWidth, '前提：抽屉右边有边框').toBeGreaterThan(0)

    // 边框占盒子最右边的 borderWidth 宽：点在它的正中，纵向取抽屉的中间（这里目录下面是一片空白）
    await userEvent.click(drawer, { position: { x: width - borderWidth / 2, y: height / 2 } })
    expect(document.querySelector('[aria-label="目录"]'), '点边框不该关').not.toBeNull()
    expect(document.documentElement.style.overflow, '没关，锁还在').toBe('hidden')

    // 边框外面的第一列像素已经是遮罩：指针的横坐标恰好等于盒子的右沿（盒子的右沿不含在盒子里；整数坐标的鼠标事件就落在这一列）
    await userEvent.click(drawer, { position: { x: width, y: height / 2 } })
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
    expect(document.documentElement.style.overflow, '点遮罩关掉以后锁解开').toBe('')
  })

  it('Tab 出不去：背景整体惰性，焦点只在抽屉里循环', async () => {
    const { drawer } = await openDrawerByKeyboard()
    const dialog = drawer.element()

    // 背景里的元素拿不到焦点（原生模态：抽屉之外的文档整体 inert）
    const brand = document.querySelector<HTMLElement>('.docs-brand')!
    brand.focus()
    expect(document.activeElement === brand, '模态开着，背景里的链接不该能拿到焦点').toBe(false)

    // 从抽屉里最后一个可聚焦元素往后 Tab：焦点只在抽屉里，或者暂时离开页面（浏览器界面），不会落到背景里的元素上
    const focusables = [...dialog.querySelectorAll<HTMLElement>('a[href], button')]
    expect(focusables.length, '前提：抽屉里有可聚焦的元素').toBeGreaterThan(2)
    focusables.at(-1)!.focus()
    for (let i = 1; i <= 8; i++) {
      await userEvent.tab()
      const active = document.activeElement
      expect(active === document.body || dialog.contains(active), `第 ${i} 次 Tab 后焦点跑到了抽屉外：${active?.outerHTML.slice(0, 80)}`).toBe(true)
    }
  })

  // 最终评审 S6：抽屉顶部吸顶的「关闭目录」那一栏盖在滚过的目录项上面。Shift+Tab 回退到正好被它盖住的链接时，浏览器认为
  // 链接在可见区里、不滚动，焦点所在的链接就被挡住。抽屉的 scroll-padding-top 让出这一栏的高度，浏览器会把链接滚到它下面。
  it('Shift+Tab 回退到被吸顶的「关闭目录」栏盖住的链接：抽屉滚到它露出来', async () => {
    const { drawer } = await openDrawerByKeyboard('/components/Button')
    const dialog = drawer.element() as HTMLElement
    expect(dialog.scrollHeight, '前提：目录比抽屉高，抽屉自己能滚').toBeGreaterThan(dialog.clientHeight)
    const bar = dialog.querySelector<HTMLElement>('.docs-drawer-header')!
    const links = [...dialog.querySelectorAll<HTMLElement>('a[href]')]
    const [target, next] = [links[20]!, links[21]!]
    // 把 target 滚到抽屉的最上沿：它正好藏在吸顶的关闭按钮栏下面，下一项就在它下面
    dialog.scrollTop += target.getBoundingClientRect().top - dialog.getBoundingClientRect().top
    expect(target.getBoundingClientRect().bottom, '前提：target 被关闭按钮栏盖住').toBeLessThanOrEqual(bar.getBoundingClientRect().bottom)
    next.focus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(document.activeElement, '焦点回退到了 target').toBe(target)
    await expect.poll(() => target.getBoundingClientRect().top >= bar.getBoundingClientRect().bottom - 1, { message: 'target 在关闭按钮栏下面露出来' }).toBe(true)
  })

  it('⌘K 搜索开在抽屉上面时，Esc 一次只关搜索，抽屉还在', async () => {
    const { screen, drawer } = await openDrawerByKeyboard()
    await userEvent.keyboard('{Control>}k{/Control}')
    const search = screen.getByRole('dialog', { name: '搜索文档' })
    await expect.element(search).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect.element(search).not.toBeInTheDocument()
    await expect.element(drawer).toBeInTheDocument()
    expect((drawer.element() as HTMLDialogElement).open, '搜索关掉之后抽屉仍是打开的').toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.element(drawer).not.toBeInTheDocument()
  })

  // 遗留问题 L10：原生模态对话框只让抽屉之外的文档惰性，并不拦页面自己的滚动——鼠标滚轮打在抽屉或遮罩上，底下的页面照样跟着滚
  // （抽屉自己滚不动、或者滚到头的时候尤其明显）。抽屉开着期间锁住页面的滚动，关掉以后还原。
  describe('抽屉开着时底下的页面不能滚动', () => {
    /** 设计变量栏目的目录只有十几项，抽屉比窗口矮、自己滚不动：滚轮打在抽屉上没有谁接着，不锁的话就一路传给底下的页面 */
    async function openShortDrawer() {
      const opened = await openDrawerByKeyboard('/tokens/color')
      const dialog = opened.drawer.element() as HTMLDialogElement
      expect(dialog.scrollHeight, '前提：抽屉自己滚不动').toBeLessThanOrEqual(dialog.clientHeight)
      const scroller = document.scrollingElement as HTMLElement
      // 颜色页的正文是按需加载的，等它到齐、页面比窗口长得多
      await expect.poll(() => scroller.scrollHeight, LAZY_WAIT).toBeGreaterThan(scroller.clientHeight + 1000)
      return { ...opened, scroller }
    }
    const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 400))

    it('滚轮打在抽屉上，页面纹丝不动；关上抽屉以后同样的滚轮又能滚', async () => {
      const { screen, drawer, scroller } = await openShortDrawer()
      expect(scroller.scrollTop, '前提：页面在最上面').toBe(0)
      await userEvent.wheel(drawer, { delta: { y: 400 } })
      await settle()
      expect(scroller.scrollTop, '抽屉开着，页面不该被滚动').toBe(0)

      await userEvent.keyboard('{Escape}')
      await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
      // 对照：同样的滚轮，抽屉关掉以后滚得动——上面的「纹丝不动」不是因为这个环境里滚轮本来就滚不动页面
      await userEvent.wheel(screen.getByRole('heading', { level: 1 }), { delta: { y: 400 } })
      await expect.poll(() => scroller.scrollTop, { message: '抽屉关掉以后页面又能滚' }).toBeGreaterThan(0)
    })

    it('锁的是 <html> 的溢出设置；关掉以后还原成锁之前的取值，不是一律清空', async () => {
      const root = document.documentElement
      root.style.overflow = 'scroll'
      try {
        const { screen } = await openDrawerByKeyboard('/tokens/color')
        expect(root.style.overflow, '抽屉开着').toBe('hidden')
        expect(getComputedStyle(root).overflowY, '视口的滚动被锁住').toBe('hidden')
        await userEvent.keyboard('{Escape}')
        await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
        expect(root.style.overflow, '关掉以后还原成锁之前的内联取值').toBe('scroll')
      } finally {
        root.style.removeProperty('overflow')
        if (root.getAttribute('style') === '') root.removeAttribute('style')
      }
    })

    it('抽屉不是被「关」掉、而是因为视口拉宽被收起时，也要解锁', async () => {
      const { screen } = await openDrawerByKeyboard('/tokens/color')
      expect(document.documentElement.style.overflow, '抽屉开着').toBe('hidden')
      await page.viewport(1100, 800)
      await expect.poll(() => document.querySelector('.docs-sidebar')).not.toBeNull()
      await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
      expect(document.documentElement.style.overflow, '抽屉收起以后页面又能滚').toBe('')
    })

    it('路由从外面变了（不点抽屉里的任何东西）：抽屉收起，锁也解开', async () => {
      const styleBefore = document.documentElement.getAttribute('style')
      const { screen } = await openDrawerByKeyboard('/tokens/color')
      navigateHandle!('/tokens/typography')
      await expect.element(screen.getByTestId('location')).toHaveTextContent('/tokens/typography')
      await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
      expect(document.documentElement.style.overflow, '换页把抽屉收起以后页面又能滚').toBe('')
      expect(document.documentElement.getAttribute('style'), '内联样式回到锁之前的样子，不多留一个空的 style 属性').toBe(styleBefore)
    })

    it('抽屉开着时外壳被卸载：锁也解开', async () => {
      const styleBefore = document.documentElement.getAttribute('style')
      const { screen } = await openDrawerByKeyboard('/tokens/color')
      await screen.unmount()
      expect(document.documentElement.style.overflow, '卸载时归还').toBe('')
      expect(document.documentElement.getAttribute('style')).toBe(styleBefore)
    })

    // 假的 <html>：clientWidth 由用例给，不碰真页面的滚动
    const fakeRoot = (clientWidth = 800) => {
      const element = document.createElement('div')
      Object.defineProperty(element, 'clientWidth', { value: clientWidth })
      return element
    }

    // 评审 M2：两处锁重叠（比如以后搜索弹窗也要锁）时，第二处不能把「已经被第一处改成 hidden」的值当成原来的取值记下来，
    // 也不能有一处先解开就放开另一处还要的锁
    it('两处锁重叠：先解开第一处，页面仍是锁住的；两处都解开才还原成最初的取值；同一个解锁函数调两次不会多减', () => {
      const root = fakeRoot()
      root.style.overflow = 'scroll'
      const first = lockPageScroll(root, 800)
      const second = lockPageScroll(root, 800)
      expect(root.style.overflow).toBe('hidden')
      first()
      expect(root.style.overflow, '还有一处锁没解开').toBe('hidden')
      first()
      expect(root.style.overflow, '同一个解锁函数再调一次，不能把另一处的锁也放开').toBe('hidden')
      second()
      expect(root.style.overflow, '两处都解开才还原成最初的取值（不是第一处锁住之后的 hidden）').toBe('scroll')
    })

    it('两处锁重叠、解锁顺序颠倒（先解第二处再解第一处）：结果相同', () => {
      const root = fakeRoot()
      root.style.overflow = 'scroll'
      const first = lockPageScroll(root, 800)
      const second = lockPageScroll(root, 800)
      second()
      expect(root.style.overflow, '第一处还没解开').toBe('hidden')
      first()
      expect(root.style.overflow).toBe('scroll')
    })

    it('第二处锁不重复补滚动条的宽度：经典滚动条在第一处锁住之后已经消失，第二处再量就是 0，不能把右内边距改回 0', () => {
      const root = fakeRoot(785)
      const first = lockPageScroll(root, 800)
      expect(root.style.paddingRight).toBe('15px')
      const second = lockPageScroll(root, 800)
      expect(root.style.paddingRight, '第二处锁不改右内边距').toBe('15px')
      first()
      second()
      expect(root.style.paddingRight).toBe('')
    })

    it('最初没有内联样式：解锁以后不留 style 属性（也不留空的 style=""）', () => {
      for (const clientWidth of [800, 785]) {
        const root = fakeRoot(clientWidth)
        expect(root.hasAttribute('style')).toBe(false)
        const unlock = lockPageScroll(root, 800)
        expect(root.hasAttribute('style')).toBe(true)
        unlock()
        expect(root.hasAttribute('style'), `clientWidth ${clientWidth}：解锁以后不留 style 属性`).toBe(false)
      }
    })

    // 无头 Chromium 的滚动条是隐藏的（宽度 0），真页面上量不到占位的滚动条：用假的 <html>（clientWidth 比视口窄 15）验证补偿
    it('经典（占位）滚动条：锁住时补一段等宽的右内边距，页面宽度不跳；覆盖式滚动条不补；解锁时都还原', () => {
      const classic = fakeRoot(785)
      classic.style.paddingRight = '4px'
      const unlock = lockPageScroll(classic, 800)
      expect(classic.style.overflow).toBe('hidden')
      expect(classic.style.paddingRight, '补的就是滚动条的宽度（800 减 785）').toBe('15px')
      unlock()
      expect(classic.style.overflow).toBe('')
      expect(classic.style.paddingRight, '解锁时还原成锁之前的内联取值').toBe('4px')

      const overlay = fakeRoot(800)
      const unlockOverlay = lockPageScroll(overlay, 800)
      expect(overlay.style.overflow).toBe('hidden')
      expect(overlay.style.paddingRight, '覆盖式滚动条不占位，什么都不补').toBe('')
      unlockOverlay()
      expect(overlay.style.overflow).toBe('')
    })
  })
})

// 最终评审 M5：原来每个页面的标题都是 index.html 里那一个，浏览器标签、历史记录、书签里分不清。
// 格式：「页面 · 栏目 · 叮咚设计系统」；不属于任何栏目的地址（如未找到页）用 index.html 的默认标题。
describe('页面标题', () => {
  it('组件页、设计变量类别页、指南页各有自己的标题，换页跟着变', async () => {
    const button = findContract('Button')!
    await renderAt('/components/Button')
    await expect.poll(() => document.title).toBe(`${button.label} ${button.name} · 组件 · 叮咚设计系统`)
    navigateHandle!('/tokens/color')
    await expect.poll(() => document.title).toBe(`${TOKEN_CATEGORY_LABELS.color} · 设计变量 · 叮咚设计系统`)
    const guide = allGuides[0]!
    navigateHandle!(`/guides/${guide.slug}`)
    await expect.poll(() => document.title).toBe(`${guide.title} · 指南 · 叮咚设计系统`)
  })

  it('不属于任何栏目的地址是 index.html 里的默认标题；外壳卸载后标题复原', async () => {
    const before = document.title
    const defaultTitle = /<title>([^<]+)<\/title>/.exec(indexHtml)?.[1]
    expect(defaultTitle, '前提：index.html 有 <title>').toBeTruthy()
    const screen = await renderAt('/pages')
    await expect.poll(() => document.title).toBe('全部页面 · 页面 · 叮咚设计系统')
    navigateHandle!('/no-such-page')
    await expect.poll(() => document.title).toBe(defaultTitle)
    await screen.unmount()
    expect(document.title, '卸载后还原成外壳挂载之前的标题').toBe(before)
  })
})

// 最终评审 M7：把地址删到栏目那一级（/tokens、/guides）曾显示「没有找到这个页面」。改成跳到栏目的第一页（替换当前地址）。
describe('栏目入口地址', () => {
  it('/tokens 跳到第一个类别 /tokens/color；是替换，后退回到来的页面，不会又被跳回来', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/no-such-page', '/tokens']} initialIndex={1}>
        <App />
        <LocationProbe />
        <NavigateProbe />
      </MemoryRouter>,
    )
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/tokens\/color$/)
    await expect.element(screen.getByRole('heading', { level: 1, name: /设计变量 · 颜色/ })).toBeInTheDocument()
    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/no-such-page$/)
  })

  // 2026-10-09 设计负责人同意舍弃「设计变量 · 组件值」页（与各组件页的「设计变量」一节重复）：旧地址可能还留在书签、聊天记录里，
  // 跳到组件总览（组件值都在各组件页上），不显示「未知类别」；是替换，后退回到来的页面
  it('旧地址 /tokens/component（已舍弃的「组件值」页）跳到组件总览 /components；是替换，后退回到来的页面', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/no-such-page', '/tokens/component']} initialIndex={1}>
        <App />
        <LocationProbe />
        <NavigateProbe />
      </MemoryRouter>,
    )
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/components$/)
    await expect.element(screen.getByRole('navigation', { name: '组件目录' }).getByRole('link', { name: '全部组件' })).toHaveAttribute('aria-current', 'page')
    expect(document.body.textContent).not.toContain('未知类别')
    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/no-such-page$/)
  })

  it('设计变量目录里没有「组件值」，也没有任何指向 /tokens/component 的链接', async () => {
    const screen = await renderAt('/tokens/color')
    const nav = screen.getByRole('navigation', { name: '设计变量目录' })
    await expect.element(nav.getByRole('link', { name: '颜色' })).toBeInTheDocument()
    expect(nav.element().textContent).not.toContain('组件值')
    expect(document.querySelector('a[href^="/tokens/component"]')).toBeNull()
  })

  it('/guides 跳到第一篇指南；「指南」栏目标签也指向第一篇（取自指南列表，不写死）', async () => {
    const first = allGuides[0]!
    const screen = await renderAt('/guides')
    await expect.element(screen.getByTestId('location')).toHaveTextContent(new RegExp(`^/guides/${first.slug}$`))
    await expect.element(screen.getByRole('heading', { level: 1, name: first.title })).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '指南' })).toHaveAttribute('href', `/guides/${first.slug}`)
  })

  it('首页 / 也跳到第一篇文章（简介）；是替换，后退回到来的页面，不会又被跳回来', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/no-such-page', '/']} initialIndex={1}>
        <App />
        <LocationProbe />
        <NavigateProbe />
      </MemoryRouter>,
    )
    await expect.element(screen.getByTestId('location')).toHaveTextContent(new RegExp(`^/start/${allStart[0]!.slug}$`))
    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/no-such-page$/)
  })

  it('/start 跳到第一篇文章；「快速入门」栏目标签也指向第一篇（取自登记，不写死）', async () => {
    const first = allStart[0]!
    const screen = await renderAt('/start')
    await expect.element(screen.getByTestId('location')).toHaveTextContent(new RegExp(`^/start/${first.slug}$`))
    await expect.element(screen.getByRole('heading', { level: 1, name: first.title })).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '快速入门' })).toHaveAttribute('href', `/start/${first.slug}`)
  })
})

// 快速入门栏目（设计说明 2026-11-10）：左侧目录分两组，组里夹着一条外链「Figma」。
describe('快速入门栏目', () => {
  it('「快速入门」是最左边的栏目标签；在它的文章上它是当前栏目', async () => {
    const screen = await renderAt('/start/quick-start')
    const tabs = screen.getByRole('navigation', { name: '栏目' })
    expect(tabs.element().querySelector('a')!.textContent).toBe('快速入门')
    await expect.element(tabs.getByRole('link', { name: '快速入门' })).toHaveAttribute('aria-current', 'true')
    await expect.element(tabs.getByRole('link', { name: '组件' })).not.toHaveAttribute('aria-current')
  })

  it('左侧目录分「概览」「面向智能体的 UI」两组，按登记的顺序列出；当前篇带 aria-current', async () => {
    const screen = await renderAt('/start/quick-start')
    const nav = screen.getByRole('navigation', { name: '快速入门目录' })
    const text = nav.element().textContent!
    for (const title of ['概览', '面向智能体的 UI']) expect(text).toContain(title)
    expect([...nav.element().querySelectorAll('a')].map((a) => a.textContent)).toEqual(['简介', '快速开始', '设计原则', '命令行', 'npm 包', 'Figma', 'Agent Skills', 'AGENTS.md', 'CLAUDE.md', 'DESIGN.md', 'LLM 文档'])
    await expect.element(nav.getByRole('link', { name: '快速开始' })).toHaveAttribute('aria-current', 'page')
  })

  it('「Figma」是外链：在新标签页打开设计稿，读屏读出「在新标签页打开」，不会被当成当前页', async () => {
    const screen = await renderAt('/start/introduction')
    const link = screen.getByRole('navigation', { name: '快速入门目录' }).getByRole('link', { name: /Figma/ })
    await expect.element(link).toHaveAttribute('href', FIGMA_UI_KITS_URL)
    await expect.element(link).toHaveAttribute('target', '_blank')
    await expect.element(link).toHaveAccessibleName('Figma（在新标签页打开）')
    await expect.element(link).not.toHaveAttribute('aria-current')
    expect(link.element().getAttribute('rel')).toContain('noreferrer')
  })

  it('文章按需加载后显示正文；页面标题是「文章 · 快速入门 · 叮咚设计系统」', async () => {
    const screen = await renderAt('/start/cli')
    await expect.element(screen.getByRole('heading', { level: 1, name: '命令行' }), LAZY_WAIT).toBeInTheDocument()
    await expect.poll(() => document.title).toBe('命令行 · 快速入门 · 叮咚设计系统')
  })

  it('地址里的文章没有登记时显示「未找到文章」', async () => {
    const screen = await renderAt('/start/not-exist')
    await expect.element(screen.getByText('未找到文章「not-exist」。')).toBeInTheDocument()
  })
})

// 最终评审 I-2：外壳原来没有任何悬停反馈，按钮也都是箭头光标（Tailwind 的预设样式把 <button> 设成 cursor: default）。
describe('悬停与光标', () => {
  /** 某个设计变量在当前主题下的实际文字颜色：预期值由变量说，不在测试里抄取值 */
  function colorOfVar(cssVar: string): string {
    const probe = document.createElement('span')
    probe.style.color = `var(${cssVar})`
    document.body.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }

  /** 某个颜色类在当前主题下的实际颜色：预期值由类名说，不在测试里抄取值 */
  function colorOfClass(className: string): string {
    const probe = document.createElement('span')
    probe.className = className
    document.body.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }

  afterEach(async () => {
    // 把鼠标移开，免得停在某个元素上影响后面的用例
    await userEvent.unhover(document.body)
  })

  it('可点的控件都是手形光标：搜索框、深浅色切换、菜单按钮、复制为 Markdown、链接小标签、代码的复制与展开', async () => {
    withoutPreviewFrames()
    await page.viewport(900, 800) // 窄屏才有「打开目录」按钮
    const screen = await renderAt('/components/ReviewArea') // 楼层的示例代码长，有「展开代码」按钮
    await expect.element(screen.getByRole('button', { name: '展开代码' }).first()).toBeInTheDocument()
    // 组件实现（antd-mobile）被加载后，它的全局样式会给所有 <button> 加上 cursor: pointer——只有加载过组件实现的时候才有，
    // 外壳不能靠它（首页、设计变量页上就没有）。用一条同样特指性、排在后面的规则把它压回浏览器默认，量到的才是外壳自己的样式
    const withoutLibraryCursor = document.createElement('style')
    withoutLibraryCursor.textContent = 'button { cursor: default; }'
    document.head.append(withoutLibraryCursor)
    const plain = document.createElement('button')
    document.body.append(plain)
    try {
      expect(getComputedStyle(plain).cursor, '对照：不带文档站类名的按钮是浏览器默认的箭头').toBe('default')
      // 链接小标签里「源码」是按钮（点了复制路径），「设计变量」是链接（链接本来就是手形）：查按钮那一个
      const selectors = ['.docs-search-trigger', '.docs-segmented-item', '.docs-icon-button', '.docs-pill-button', 'button.docs-link-chip', '.docs-code-copy', '.docs-code-toggle']
      for (const selector of selectors) {
        const element = document.querySelector(selector)
        expect(element, `前提：页面上有 ${selector}`).not.toBeNull()
        expect(getComputedStyle(element!).cursor, `${selector} 的光标`).toBe('pointer')
      }
    } finally {
      plain.remove()
      withoutLibraryCursor.remove()
    }
  })

  it('左侧目录项、栏目标签、本页目录项悬停时文字变成正文色', async () => {
    withoutPreviewFrames()
    const screen = await renderAt('/components/Button')
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.poll(() => toc.element().querySelectorAll('a').length, LAZY_WAIT).toBeGreaterThan(2)
    // 等滚动定位 effect 标出当前项，再选未激活项；否则刚取到的「用法」可能在断言前成为当前项。
    await expect.poll(() => toc.element().querySelector('a[aria-current="location"]'), LAZY_WAIT).not.toBeNull()
    // 未选中的导航文字用 docs.color.fg-nav（原始灰 #737373，设计负责人 2026-09-30 决定 D2），不再是次级文字色。预期值由设计变量说：
    // 用一个临时元素带上 var(--docs-color-fg-nav) 量出来（不再为它专门留一个没人用的 .docs-fg-nav 类）
    const fg = colorOfClass('docs-fg')
    const muted = colorOfVar('--docs-color-fg-nav')
    expect(fg, '前提：正文色与导航文字色不同').not.toBe(muted)
    const targets = [
      document.querySelector<HTMLElement>('nav[aria-label="组件目录"] a:not([aria-current])')!,
      document.querySelector<HTMLElement>('nav[aria-label="栏目"] a:not([aria-current])')!,
      document.querySelector<HTMLElement>('nav[aria-label="本页目录"] a:not([aria-current])')!,
    ]
    for (const target of targets) {
      expect(getComputedStyle(target).color, `${target.textContent} 平时是导航文字色`).toBe(muted)
      await userEvent.hover(target)
      await expect.poll(() => getComputedStyle(target).color, { message: `${target.textContent} 悬停时` }).toBe(fg)
    }
  })

  // 遗留问题 L5：设计变量页里用 ui 的 Pressable 做的复制、详情、演示按钮。Pressable 渲染的是一个没有样式的原生按钮，光标只能由调用方的类名给；
  // 没给的话，没加载过组件实现的页面上是箭头，加载过（antd-mobile 的全局样式给所有按钮 cursor: pointer）才碰巧是手形。
  // 用与上面那条用例同样的办法，把组件实现的全局光标压回浏览器默认，量到的才是文档站自己的样式。压回去的那条规则必须在页面（连同它按需加载的
  // 组件实现样式）加载完之后才加：早加的话，后加载的组件实现样式排在它后面，特指性相同、后来者赢，又把光标改回了手形，用例就量不出东西。
  describe('设计变量页里 ui 的 Pressable 做的按钮（遗留问题 L5）', () => {
    let withoutLibraryCursor: HTMLStyleElement | undefined
    const neutralizeLibraryCursor = () => {
      withoutLibraryCursor = document.createElement('style')
      withoutLibraryCursor.textContent = 'button { cursor: default; }'
      document.head.append(withoutLibraryCursor)
    }
    afterEach(() => withoutLibraryCursor?.remove())

    it('对照：把组件实现的全局光标压回默认以后，不带文档站类名的按钮是箭头', () => {
      neutralizeLibraryCursor()
      const plain = document.createElement('button')
      document.body.append(plain)
      expect(getComputedStyle(plain).cursor).toBe('default')
      plain.remove()
    })

    it('颜色页：「详情」按钮、展开后的复制按钮都是手形光标', async () => {
      withoutPreviewFrames()
      const screen = await renderAt('/tokens/color')
      const toggle = screen.getByRole('button', { name: '详情' }).first()
      await expect.element(toggle).toBeInTheDocument()
      await toggle.click()
      const copies = () => [...document.querySelectorAll<HTMLElement>('button[aria-label^="复制 "]')]
      await expect.poll(() => copies().length, { message: '前提：展开以后有复制按钮' }).toBeGreaterThan(0)
      neutralizeLibraryCursor()
      expect(getComputedStyle(toggle.element()).cursor, '「详情」').toBe('pointer')
      for (const copy of copies()) expect(getComputedStyle(copy).cursor, copy.getAttribute('aria-label')!).toBe('pointer')
    })

    it('动效页：「播放」演示按钮是手形光标', async () => {
      withoutPreviewFrames()
      const screen = await renderAt('/tokens/motion')
      const play = screen.getByRole('button', { name: '播放' })
      await expect.element(play).toBeInTheDocument()
      neutralizeLibraryCursor()
      expect(getComputedStyle(play.element()).cursor, '「播放」').toBe('pointer')
    })
  })
})

/** 整页没有横向滚动：文档的内容宽度不超过视口 */
const pageWidths = () => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })

// 最终评审 I-1：手机宽度（窄于 docs.breakpoint-compact）下，搜索入口曾缩到 16 宽（触屏没有 ⌘K，它是唯一的搜索入口）、
// 站名和标题一字一行、好几个页面能横向滚动。紧凑模式收窄内边距、搜索入口只留图标（可访问名称仍是「搜索」）。
describe('手机宽度（紧凑模式）', () => {
  const PHONE = { width: 375, height: 812 }

  it('375 宽：搜索入口至少 32 宽，可访问名称是「搜索」，点它打开搜索弹窗；站名不逐字换行', async () => {
    await page.viewport(PHONE.width, PHONE.height)
    const screen = await renderAt('/components/Button')
    const trigger = screen.getByRole('button', { name: '搜索', exact: true })
    await expect.element(trigger).toBeInTheDocument()
    expect(trigger.element().getBoundingClientRect().width, '搜索入口的宽度').toBeGreaterThanOrEqual(32)
    const brand = document.querySelector<HTMLElement>('.docs-brand .docs-text-brand')!
    expect(brand.getBoundingClientRect().height, '站名只占一行').toBe(parseFloat(getComputedStyle(brand).lineHeight))
    await trigger.click()
    await expect.element(screen.getByRole('dialog', { name: '搜索文档' })).toBeInTheDocument()
  })

  it('375 宽打开指南「设计变量怎么用」：内容到齐后页面没有横向滚动', async () => {
    await page.viewport(PHONE.width, PHONE.height)
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    expect(document.querySelector('[data-docs-article] table'), '前提：正文里的表格已经渲染').not.toBeNull()
    await twoFrames()
    expect(pageWidths()).toEqual({ scrollWidth: PHONE.width, clientWidth: PHONE.width })
  })

  it('375 宽打开楼层 CouponList：内容到齐后页面没有横向滚动', async () => {
    withoutPreviewFrames()
    await page.viewport(PHONE.width, PHONE.height)
    const screen = await renderAt('/components/CouponList')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect(document.querySelector('[data-docs-article] .docs-prose'), '前提：使用规则已经渲染').not.toBeNull()
    await twoFrames()
    expect(pageWidths()).toEqual({ scrollWidth: PHONE.width, clientWidth: PHONE.width })
  })

  // 最终评审复查（裁决 P35）：下面两个页面（当时还有「设计变量 · 组件值」页里 9999px 的全圆角值画成的横条，该页 2026-10-09 舍弃，用例随之删掉）
  // 在 375 宽下仍然横向滚动，原因都是里面有一块东西比一行正文还宽——文字页 32 号字的样张、页面预览里固定设备宽度（layout.screen.width，390）
  // 的手机框（放在两侧各 16 的边距里）。改成各在自己的框里收窄、换行或滚动。
  it('375 宽打开「设计变量 · 文字」：页面没有横向滚动（最大号的文字样张比一行还宽）', async () => {
    await page.viewport(PHONE.width, PHONE.height)
    const screen = await renderAt('/tokens/typography')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量 · 文字' })).toBeInTheDocument()
    await twoFrames()
    expect(pageWidths()).toEqual({ scrollWidth: PHONE.width, clientWidth: PHONE.width })
  })

  it('375 宽打开页面预览 /pages/product-detail：页面没有横向滚动，设备宽度（390）的手机框在自己的框里滚动，宽度不变', async () => {
    await page.viewport(PHONE.width, PHONE.height)
    const screen = await renderAt('/pages/product-detail')
    const frame = screen.getByTitle('页面预览')
    await expect.element(frame).toBeInTheDocument()
    await twoFrames()
    expect(pageWidths()).toEqual({ scrollWidth: PHONE.width, clientWidth: PHONE.width })
    // 手机框仍是真机宽度（预览按设备宽度 layout.screen.width，即 390 排版，不能缩）。它比正文列宽，所以外面要有一层横向滚动容器（在正文里面，不是整页），滚动由它承担
    const iframe = frame.element() as HTMLIFrameElement
    const screenWidth = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--layout-screen-width'))
    expect(iframe.getBoundingClientRect().width, '手机框的宽度不变，还是 layout.screen.width').toBe(screenWidth)
    const article = document.querySelector('[data-docs-article]')!
    let scroller: HTMLElement | null = iframe.parentElement
    while (scroller && scroller !== article && !/^(auto|scroll)$/.test(getComputedStyle(scroller).overflowX)) scroller = scroller.parentElement
    expect(scroller !== null && scroller !== article, '手机框外面要有一层横向滚动容器，在正文里面').toBe(true)
    expect(scroller!.scrollWidth, '手机框比容器宽，靠容器横向滚动').toBeGreaterThan(scroller!.clientWidth)
  })
})

// 最终评审复查（裁决 P35）：折行规则 `overflow-wrap: anywhere`（正文表格单元格与行内代码里的长字串可以在任意位置折行）最初写成了任何宽度都生效，
// 它让桌面宽度下表格的自动布局把短代码那一列压到比字串还窄，「false」「stackActions」被从中间劈成两行，71 份使用规则和 3 篇指南都带表格。
// 现在只在紧凑模式（手机宽度）生效；桌面宽度下太宽的表格改成在自己外面那一层（.docs-prose-table）里横向滚动，不撑宽整页，放得下的表格照旧撑满正文列。
describe('桌面宽度的正文表格', () => {
  /** 正文（使用规则、指南）里每张表格外面的横向滚动容器 */
  const tableScrollers = () => [...document.querySelectorAll<HTMLElement>('.docs-prose .docs-prose-table')]

  it.each([
    ['/components/Dialog', ['false', 'stackActions']],
    ['/guides/figma-writeback', ['primitive.json', 'semantic.json', 'component.json']],
  ])('1440 宽 %s：表格里的短代码 %j 各占一行，不从中间劈开', async (path, tokens) => {
    withoutPreviewFrames()
    await page.viewport(1440, 900)
    await renderAt(path)
    const codes = () => [...document.querySelectorAll<HTMLElement>('.docs-prose td code')].filter((code) => tokens.includes(code.textContent ?? ''))
    // 使用规则、指南正文都是按需加载的：等表格里的代码出现
    await expect.poll(() => new Set(codes().map((code) => code.textContent)).size, LAZY_WAIT).toBe(tokens.length)
    await twoFrames()
    for (const code of codes()) expect(code.getClientRects().length, `「${code.textContent}」占了几行`).toBe(1)
  })

  it.each([900, 1024])('%d 宽打开楼层 SoulRecipe：使用规则里太宽的表格在自己外面的容器里横向滚动，页面没有横向滚动', async (width) => {
    withoutPreviewFrames()
    await page.viewport(width, 900)
    const screen = await renderAt('/components/SoulRecipe')
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量' })).toBeInTheDocument()
    expect(document.querySelector('[data-docs-article] .docs-prose table'), '前提：使用规则里的表格已经渲染').not.toBeNull()
    // 固定一个足够长的代码样本，避免「现有文案恰好撑宽表格」随字体和正文列宽变化而失效。
    // 使用真实规则表格及其滚动容器，仍验证超宽内容能滚动、整页不被撑宽。
    const cell = document.querySelector<HTMLTableCellElement>('[data-docs-article] .docs-prose table td')!
    const longCode = document.createElement('code')
    longCode.textContent = 'vars.soulRecipe.coverText'.repeat(8)
    cell.append(longCode)
    await twoFrames()
    expect(pageWidths()).toEqual({ scrollWidth: width, clientWidth: width })
    // 不是把溢出藏起来：每张表格外面都有横向滚动容器，这一档宽度下有表格比正文列还宽，撑出来的部分在容器里滚得到
    const tables = [...document.querySelectorAll<HTMLElement>('.docs-prose table')]
    expect(tableScrollers().length, '每张表格外面都套着一层容器').toBe(tables.length)
    for (const scroller of tableScrollers()) expect(getComputedStyle(scroller).overflowX, '容器是横向滚动容器').toBe('auto')
    expect(tableScrollers().filter((scroller) => scroller.scrollWidth > scroller.clientWidth).length, '前提：这个宽度下至少有一张表格比正文列宽').toBeGreaterThan(0)
  })

  // 手机宽度以外最窄的一档（刚过紧凑模式的断点）：这一档宽度下正文只有 504 宽，使用规则里 34 张表格、指南「设计变量怎么用」的第一张表都比它宽。
  // 指南由 MDX 编译，表格的容器由 rehype 插件套上；表格不能伸出正文列，撑出来的部分在容器里滚动
  it('640 宽（刚过紧凑模式的断点）打开指南「设计变量怎么用」：比正文列宽的表格在自己外面的容器里滚动，没有伸出正文列', async () => {
    await page.viewport(640, 900)
    const screen = await renderAt('/guides/tokens')
    await expect.element(screen.getByRole('heading', { level: 1, name: '设计变量怎么用' })).toBeInTheDocument()
    await twoFrames()
    expect(document.querySelector('.docs-app')!.hasAttribute('data-compact'), '前提：640 宽不是紧凑模式（长字串不折行）').toBe(false)
    const article = document.querySelector<HTMLElement>('[data-docs-article]')!
    const columnRight = article.getBoundingClientRect().right - parseFloat(getComputedStyle(article).paddingRight)
    expect(document.querySelectorAll('.docs-prose table').length, '前提：指南里有表格').toBeGreaterThan(0)
    expect(tableScrollers().length, '每张表格外面都套着一层容器').toBe(document.querySelectorAll('.docs-prose table').length)
    expect(tableScrollers().filter((scroller) => scroller.scrollWidth > scroller.clientWidth).length, '前提：这个宽度下有表格比正文列宽').toBeGreaterThan(0)
    for (const scroller of tableScrollers()) {
      expect(getComputedStyle(scroller).overflowX, '容器是横向滚动容器').toBe('auto')
      expect(scroller.getBoundingClientRect().right, '容器没有伸出正文列').toBeLessThanOrEqual(columnRight + 1)
    }
    expect(pageWidths()).toEqual({ scrollWidth: 640, clientWidth: 640 })
  })

  // 放得下的表格不受影响：容器只在表格比正文列宽时才用得上。GitHub 的写法（table 自己 display: block、width: max-content）会让每张短表缩成内容那么宽
  // （实测 169 张表里 116 张变窄，Dialog 的第一张表 816 缩到 674），与「表格：全宽」的排版不一致，所以用容器
  it.each(['/components/Dialog', '/guides/tokens'])('1440 宽 %s：放得下的表格照旧撑满正文列', async (path) => {
    withoutPreviewFrames()
    await page.viewport(1440, 900)
    await renderAt(path)
    await expect.poll(() => tableScrollers().length, LAZY_WAIT).toBeGreaterThan(0)
    await twoFrames()
    const fitting = tableScrollers().filter((scroller) => scroller.scrollWidth <= scroller.clientWidth)
    expect(fitting.length, '前提：有放得下的表格').toBeGreaterThan(0)
    for (const scroller of fitting) {
      const table = scroller.querySelector('table')!
      expect(table.getBoundingClientRect().width, `「${scroller.querySelector('th')?.textContent}」表的宽度`).toBeGreaterThanOrEqual(scroller.clientWidth - 1)
    }
  })
})

// 段落与列表项里没有空格的长行内代码（字段名串、文件路径）：640 起是桌面宽度，`overflow-wrap: anywhere` 只在紧凑模式生效（见上面），
// 表格外面有滚动容器兜着，段落和列表项里的没有。一串比正文列还宽的字在 640 到约 700 宽下伸出正文列，把整页撑出横向滚动条
// （生产构建实测：CouponList 640 宽多 30、figma-writeback 640 宽多 59、680 宽多 19；680 起 CouponList 的字串只是伸进右边的留白，页面还不滚动）。
// 段落与列表项里的行内代码用 `overflow-wrap: break-word`：放不下一整行的字串在行尾折断，放得下的短代码不受影响。
describe('桌面宽度的段落与列表里的行内代码', () => {
  // 两页里没有空格、比 640 宽的正文列（504）还宽的一串：CouponList 使用规则一段里用斜杠连成一串的八个字段名（586 宽，每个字段名各是一个行内代码），
  // figma-writeback 指南列表项里一个 72 个字符的路径（587 宽，一个行内代码）
  const COUPON_FIELDS = 'title/memberBadge/remainingHint/expiry/note/scope/button/expanded'
  const FIGMA_PATH = 'packages/tokens/dist/figma/{primitive,semantic,component,composite}.json'
  /** 正文里含这一串字的段落或列表项 */
  const blockWith = (run: string) => [...document.querySelectorAll<HTMLElement>('.docs-prose p, .docs-prose li')].find((block) => block.textContent?.includes(run))

  it.each([
    [640, '/components/CouponList', COUPON_FIELDS],
    [680, '/components/CouponList', COUPON_FIELDS],
    [640, '/guides/figma-writeback', FIGMA_PATH],
    [680, '/guides/figma-writeback', FIGMA_PATH],
  ])('%d 宽打开 %s：没有空格的长行内代码在正文列里折行，页面没有横向滚动', async (width, path, run) => {
    withoutPreviewFrames()
    await page.viewport(width, 900)
    await renderAt(path)
    // 使用规则、指南正文都是按需加载的：等那一串字出现
    await expect.poll(() => blockWith(run), LAZY_WAIT).toBeDefined()
    await twoFrames()
    expect(document.querySelector('.docs-app')!.hasAttribute('data-compact'), '前提：这个宽度不是紧凑模式（紧凑模式本来就折）').toBe(false)
    expect(pageWidths()).toEqual({ scrollWidth: width, clientWidth: width })
    // 页面没有滚动不等于没有伸出去：字串也可能只是伸进右边的留白。每个行内代码都在它所在的段落或列表项的右边缘之内
    const block = blockWith(run)!
    const blockRight = block.getBoundingClientRect().right
    for (const code of block.querySelectorAll('code')) {
      for (const rect of code.getClientRects()) expect(rect.right, `「${code.textContent}」伸出了正文列`).toBeLessThanOrEqual(blockRight + 1)
    }
  })

  // 放得下的短代码不受影响：规则只折放不下一整行的字串。1440 宽的正文列有 816，比上面两串都宽，这两页里的短代码各占一行
  it.each([
    ['/components/CouponList', ['button', 'expanded']],
    ['/guides/figma-writeback', ['primitive.json', 'semantic.json', 'component.json', 'composite.json']],
  ])('1440 宽 %s：段落与列表里的短行内代码 %j 各占一行，不从中间劈开', async (path, tokens) => {
    withoutPreviewFrames()
    await page.viewport(1440, 900)
    await renderAt(path)
    const codes = () => [...document.querySelectorAll<HTMLElement>('.docs-prose p code, .docs-prose li code')].filter((code) => tokens.includes(code.textContent ?? ''))
    // 使用规则、指南正文都是按需加载的：等这几个行内代码出现
    await expect.poll(() => new Set(codes().map((code) => code.textContent)).size, LAZY_WAIT).toBe(tokens.length)
    await twoFrames()
    for (const code of codes()) expect(code.getClientRects().length, `「${code.textContent}」占了几行`).toBe(1)
  })
})
