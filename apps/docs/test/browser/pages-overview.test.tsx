// 页面总览（方案 §7.1）：每个页面一张卡片（缩小的实时预览 + 标题、id、状态数、骨架类型），点击进入预览页。
// 第一个 describe 是简报的用例（进入视口后等缩略图用共享的 LAZY_WAIT）；后面几个是补的：不存在的页面外壳照常（评审重点 5）、
// 卡片的内容与共用的网格类、左侧目录的「总览 > 全部页面」与栏目标签、缩略图的缩放（按卡片宽度算、第一次绘制就是最终高度）、
// 缩略图 iframe 进入视口才挂载并且不可聚焦不可点、排队加载（同时加载的有上限，见 src/pages/pages/load-queue.ts：
// 实测大屏上 6、7 张一起开会撑爆浏览器的请求上限，后面几张留下空白）、深色外壳里舞台仍是浅色、预览页套在新外壳里的标题样式。
//
// 每张缩略图都是一个完整的预览应用（开发服务器上一次要请求近千个模块）。整个套件并行跑的时候，开发服务器本来就被拖得很紧：
// component-page、preview-rendering 里等 Button 预览渲染的用例，在负载高的机器上偶尔会超过 10 秒（不含本文件时同样会，见提交说明）。
// 本文件不给它添负担：不需要缩略图的用例用 withoutPreviewFrames() 让它们永远不挂载；需要 iframe 存在的用例，iframe 一律改指到
// about:blank（lightPreviewFrames，原来的地址记在 data-preview-src 里）。缩略图里的预览真能渲染出页面，靠 preview-rendering.test.tsx
// （预览入口本身）与人工在真实浏览器里的核对，这里不再重复加载。
import { Suspense, lazy } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allPageNav, TEMPLATE_TYPE_LABELS } from '../../src/data/pages.js'
import { createLoadQueue } from '../../src/pages/pages/load-queue.js'
import { PagesOverview } from '../../src/pages/pages/PagesOverview.js'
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

const overviewCards = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]
const thumbOf = (card: Element) => card.querySelector<HTMLElement>('.docs-page-thumb')!
const frameOf = (card: Element) => card.querySelector('iframe')

/** 等两帧：让异步的界面更新有机会发生 */
const twoFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

interface ObserverRecord {
  callback: IntersectionObserverCallback
  target?: Element
}

/** 可控的 IntersectionObserver 替身：自己永远不报「进入视口」，由用例对指定的卡片调 enter。没调 enter 的卡片，缩略图不会挂载。 */
function stubIntersectionObserver() {
  const records: ObserverRecord[] = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      record: ObserverRecord
      constructor(callback: IntersectionObserverCallback) {
        this.record = { callback }
        records.push(this.record)
      }
      observe(target: Element) {
        this.record.target = target
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
  return {
    /** 让这张卡片的缩略图「进入视口」。观察者是在渲染之后的副作用里建立的，先等它出现 */
    async enter(card: Element) {
      const thumb = thumbOf(card)
      await expect.poll(() => records.some((record) => record.target === thumb)).toBe(true)
      const record = records.find((r) => r.target === thumb)!
      record.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    },
  }
}

/** 不看缩略图的用例用它：没有任何一张缩略图会进入视口，iframe 就不会挂载 */
const withoutPreviewFrames = stubIntersectionObserver

/** 缩略图与页面预览页的 iframe 指向 /preview.html（整个预览应用）。把它们改指到 about:blank，其它一切照旧：原来的地址记在
 * data-preview-src 里，需要看地址的断言读它。React 用 setAttribute 设 src，所以在这一层改写。 */
function lightPreviewFrames() {
  const setAttribute = Element.prototype.setAttribute
  vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name: string, value: string) {
    if (this instanceof HTMLIFrameElement && name === 'src' && value.startsWith('/preview.html')) {
      setAttribute.call(this, 'data-preview-src', value)
      value = 'about:blank'
    }
    setAttribute.call(this, name, value)
  })
}

/** 一个元素实际的文字样式：字体、字号、字重、行高、颜色、上外边距 */
function typographyOf(element: Element) {
  const style = getComputedStyle(element)
  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
    color: style.color,
    marginTop: style.marginTop,
  }
}

/** 用一个临时元素量某一组类的实际文字样式：预期的样式由类名说，不在测试里再抄一遍数值 */
function typographyOfClass(tag: string, className: string) {
  const probe = document.createElement(tag)
  probe.className = className
  document.body.append(probe)
  const result = typographyOf(probe)
  probe.remove()
  return result
}

const cleanups: (() => void)[] = []

/** 拦住真实的 load 事件，让它到不了 React 的 onLoad：加载名额什么时候归还，由用例手动发出的 load 事件（不是真实网络）决定，
 * 结果与网络快慢无关。手动发出的事件 isTrusted 为 false，照常放行。 */
function holdLoadEvents() {
  const hold = (event: Event) => {
    if (event.isTrusted) event.stopImmediatePropagation()
  }
  document.addEventListener('load', hold, true)
  cleanups.push(() => document.removeEventListener('load', hold, true))
}

let original: { width: number; height: number }
beforeEach(() => {
  original = { width: window.innerWidth, height: window.innerHeight }
  lightPreviewFrames()
})

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
  resetThemeStoreForTests()
  await page.viewport(original.width, original.height)
})

// 浏览器模式的默认视口只有 414 宽（窄屏：没有左侧目录，网格一列，进入视口的只有第一张附近）；简报的用例就在这个视口下跑。
// 别的用例需要桌面版面时自己设成桌面宽度，afterEach 还原
const DESKTOP = { width: 1280, height: 960 }

describe('页面总览', () => {
  it('每个页面一张卡片；第一张的缩略图 iframe 挂载；点击进入预览页', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const cards = document.querySelectorAll('[data-docs-article] a.docs-overview-card')
    expect(cards.length).toBe(allPageNav.length)
    const first = allPageNav[0]!
    await expect.poll(() => cards[0]!.querySelector('iframe'), LAZY_WAIT).not.toBeNull()
    await screen.getByRole('link', { name: new RegExp(first.title) }).first().click()
    await expect.element(screen.getByRole('heading', { level: 1, name: first.title })).toBeInTheDocument()
  })

  it('页面栏目标签指向总览；不存在的页面显示未找到', async () => {
    const screen = await renderAt('/pages/not-exist')
    await expect.element(screen.getByText('未找到页面「not-exist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '页面' })).toHaveAttribute('href', '/pages')
  })
})

describe('不存在的页面', () => {
  // 评审重点 5：打开不存在的页面，显示「未找到」，外壳照常
  it('显示未找到，外壳照常：栏目标签仍是当前栏目，左侧目录都在、没有当前项，也没有预览；提示用文档站的正文样式', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/pages/not-exist')
    await expect.element(screen.getByText('未找到页面「not-exist」。')).toBeInTheDocument()
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '页面' })).toHaveAttribute('aria-current', 'true')

    const nav = screen.getByRole('navigation', { name: '页面目录' })
    await expect.element(nav.getByRole('link', { name: '全部页面' })).toBeInTheDocument()
    expect(nav.element().querySelectorAll('a'), '目录里有「全部页面」和每个页面').toHaveLength(allPageNav.length + 1)
    expect(nav.element().querySelector('[aria-current="page"]'), '没有哪一项是当前项').toBeNull()
    expect(document.querySelector('[data-docs-article] iframe'), '没有预览').toBeNull()

    const message = screen.getByText('未找到页面「not-exist」。').element()
    expect(typographyOf(message)).toEqual(typographyOfClass('p', 'docs-text-body docs-fg-muted'))
  })
})

describe('页面总览：卡片', () => {
  beforeEach(async () => {
    withoutPreviewFrames()
    await page.viewport(DESKTOP.width, DESKTOP.height)
  })

  it('每页一张卡片，链接到 /pages/<id>，顺序与目录一致；卡片上是标题、页面 id、状态数与骨架类型的中文名', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.map((card) => card.getAttribute('href'))).toEqual(allPageNav.map((entry) => `/pages/${entry.id}`))
    for (const [index, entry] of allPageNav.entries()) {
      const card = cards[index]!
      const label = TEMPLATE_TYPE_LABELS[entry.templateType]
      expect(label, `骨架类型「${entry.templateType}」要有中文名，不然卡片上露出的是英文的注册名`).toBeDefined()
      expect([...card.querySelectorAll('.docs-overview-card-title > span')].map((span) => span.textContent), `${entry.id} 的标题与 id`).toEqual([entry.title, entry.id])
      expect(card.lastElementChild?.textContent, `${entry.id} 的状态数与骨架类型`).toBe(`${entry.stateCount} 个状态 · ${label}`)
    }
  })

  it('网格用共用的 docs-overview-grid：桌面三列，窄屏减列（组件总览也用同一个类）', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const grid = overviewCards()[0]!.parentElement!
    expect(grid.classList.contains('docs-overview-grid')).toBe(true)
    const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length
    await page.viewport(1440, 900) // 左侧目录在，正文最宽（816）
    await expect.poll(columns).toBe(3)
    await page.viewport(500, 800) // 窄屏：正文只剩三百多像素
    await expect.poll(columns).toBeLessThan(3)
  })
})

describe('页面总览：左侧目录与栏目标签', () => {
  beforeEach(async () => {
    withoutPreviewFrames()
    await page.viewport(DESKTOP.width, DESKTOP.height)
  })

  it('左侧目录最上面是「总览 > 全部页面」，在总览页高亮；下面照旧列出每个页面', async () => {
    const screen = await renderAt('/pages')
    const nav = screen.getByRole('navigation', { name: '页面目录' })
    const all = nav.getByRole('link', { name: '全部页面' })
    await expect.element(all).toHaveAttribute('href', '/pages')
    await expect.element(all).toHaveAttribute('aria-current', 'page')
    expect([...nav.element().querySelectorAll('.docs-sidebar-group-title')].map((title) => title.textContent), '「总览」在「页面」前面').toEqual(['总览', '页面'])
    const links = [...nav.element().querySelectorAll('a')]
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/pages', ...allPageNav.map((entry) => `/pages/${entry.id}`)])
    expect(links.filter((link) => link.getAttribute('aria-current') === 'page').map((link) => link.getAttribute('href')), '只有「全部页面」是当前项').toEqual(['/pages'])
  })

  it('页面栏目标签指向 /pages，在总览页上是当前栏目；首页的「页面」小标签也指向总览', async () => {
    const overview = await renderAt('/pages')
    await expect.element(overview.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const tab = overview.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '页面' })
    await expect.element(tab).toHaveAttribute('href', '/pages')
    await expect.element(tab).toHaveAttribute('aria-current', 'true')
    await overview.unmount()

    const home = await renderAt('/')
    await expect.element(home.getByRole('heading', { level: 1, name: '叮咚设计系统' })).toBeInTheDocument()
    const chip = [...document.querySelectorAll<HTMLAnchorElement>('.docs-home-links a')].find((a) => a.textContent === '页面')
    expect(chip?.getAttribute('href')).toBe('/pages')
  })

  it('窄屏：抽屉里的「全部页面」点了以后进到总览并关闭抽屉', async () => {
    await page.viewport(900, 800)
    const screen = await renderAt('/pages/not-exist')
    await screen.getByRole('button', { name: '打开目录' }).click()
    const drawer = screen.getByRole('dialog', { name: '目录' })
    await expect.element(drawer).toBeInTheDocument()
    await drawer.getByRole('link', { name: '全部页面' }).click()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await expect.element(screen.getByRole('dialog', { name: '目录' })).not.toBeInTheDocument()
  })
})

describe('页面总览：缩略图的缩放', () => {
  beforeEach(async () => {
    withoutPreviewFrames()
    await page.viewport(DESKTOP.width, DESKTOP.height)
  })

  it('缩略图高度 = 整屏高度 × 卡片宽 / 设备宽，按卡片实际宽度算：窗口宽度变了，跟着重新算', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const thumb = thumbOf(overviewCards()[0]!)
    const root = getComputedStyle(document.documentElement)
    const screenWidth = parseFloat(root.getPropertyValue('--layout-screen-width'))
    const screenHeight = parseFloat(root.getPropertyValue('--layout-screen-height'))
    expect(screenWidth, '前提：设备宽度变量有取值').toBeGreaterThan(0)
    // clientWidth 不含边框：iframe 铺在边框以内，缩放比就是这个宽度除以设备宽度
    const heightMatches = () => Math.abs(thumb.getBoundingClientRect().height - (screenHeight * thumb.clientWidth) / screenWidth) <= 1
    expect(heightMatches(), '桌面宽度').toBe(true)

    const desktopWidth = thumb.clientWidth
    await page.viewport(700, 900)
    await expect.poll(() => thumb.clientWidth).not.toBe(desktopWidth)
    await expect.poll(heightMatches, LAZY_WAIT).toBe(true)
  })

  // 缩放比要在绘制之前量好（useLayoutEffect）：用 useEffect 的话，缩略图先带着兜底高度插进页面，绘制之后才跳到真实高度，整页的卡片都会往下挪。
  // 用 MutationObserver 看「缩略图刚插进页面、提交刚做完」那一刻的高度：它的回调在这次提交之后立刻执行，早于任何被推迟的副作用，
  // 也不像逐帧采样那样靠运气（副作用往往赶在下一帧之前就执行了，采样看不出差别）。
  // 内容要在 render() 之后才异步出现（用一个全新的 lazy 包一层，总是先挂起、等 import 完成再提交）：render() 本身包在 act 里，
  // act 会在提交的同一时刻把所有副作用一并执行完，用 useEffect 量缩放比也看不出区别；异步提交时，被推迟的副作用要晚于 MutationObserver 的回调
  it('缩略图刚插进页面时的高度就是最终高度：不先带着兜底高度画一帧再跳', async () => {
    const firstSeen = new Map<Element, number>()
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue
          for (const thumb of node.querySelectorAll('.docs-page-thumb')) {
            if (!firstSeen.has(thumb)) firstSeen.set(thumb, thumb.getBoundingClientRect().height)
          }
        }
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
    const AsyncOverview = lazy(() => import('../../src/pages/pages/PagesOverview.js').then((m) => ({ default: m.PagesOverview })))
    try {
      const screen = await render(
        <MemoryRouter>
          <Suspense fallback={null}>
            <AsyncOverview />
          </Suspense>
        </MemoryRouter>,
      )
      await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    } finally {
      observer.disconnect()
    }
    expect(firstSeen.size, '前提：每张缩略图插进页面时都记到了').toBe(allPageNav.length)
    for (const [thumb, heightWhenInserted] of firstSeen) {
      expect(heightWhenInserted, '前提：高度是量出来的，不是 0').toBeGreaterThan(0)
      expect(heightWhenInserted, '插进页面时的高度与现在一样').toBe(thumb.getBoundingClientRect().height)
    }
  })

  // 量不到缩放比（元素没有宽度，比如整个被藏起来）时，进入视口也不挂 iframe，更不能把 0 当文字渲染出来
  it('量不到缩放比：进入视口也不挂载 iframe，缩略图里没有多出来的文字', async () => {
    const io = stubIntersectionObserver()
    const screen = await render(
      <MemoryRouter>
        <div style={{ display: 'none' }}>
          <PagesOverview />
        </div>
      </MemoryRouter>,
    )
    const cards = [...screen.container.querySelectorAll<HTMLAnchorElement>('a.docs-overview-card')]
    expect(cards).toHaveLength(allPageNav.length)
    expect(thumbOf(cards[0]!).clientWidth, '前提：被藏起来，没有宽度').toBe(0)
    await io.enter(cards[0]!)
    await twoFrames()
    expect(frameOf(cards[0]!)).toBeNull()
    expect(thumbOf(cards[0]!).textContent).toBe('')
  })
})

describe('页面总览：缩略图 iframe', () => {
  beforeEach(async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
  })

  it('进入视口的那一张才挂载，指向默认状态的页面预览入口；iframe 不可聚焦、不可点、对读屏隐藏', async () => {
    const io = stubIntersectionObserver()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(document.querySelectorAll('[data-docs-article] iframe'), '一开始一张都没有挂载').toHaveLength(0)

    const entry = allPageNav[0]!
    await io.enter(cards[0]!)
    await expect.poll(() => frameOf(cards[0]!), LAZY_WAIT).not.toBeNull()
    expect(document.querySelectorAll('[data-docs-article] iframe'), '只有进入视口的那一张挂载').toHaveLength(1)
    const frame = frameOf(cards[0]!)!
    expect(frame.dataset.previewSrc, '默认状态：地址里没有 state').toBe(`/preview.html?kind=page&id=${entry.id}`)
    expect(frame.tabIndex, 'tabindex=-1：Tab 不会停在它上面').toBe(-1)
    expect(frame.getAttribute('aria-hidden'), '缩略图只是装饰，名称就在旁边').toBe('true')
    expect(getComputedStyle(frame).pointerEvents).toBe('none')

    // 缩放之后，iframe 在页面上从缩略图（边框以内）的左上角开始，宽度正好是缩略图的内宽
    const thumb = thumbOf(cards[0]!)
    const thumbRect = thumb.getBoundingClientRect()
    const frameRect = frame.getBoundingClientRect()
    expect(frameRect.left).toBeCloseTo(thumbRect.left + thumb.clientLeft, 0)
    expect(frameRect.top).toBeCloseTo(thumbRect.top + thumb.clientTop, 0)
    expect(frameRect.width).toBeCloseTo(thumb.clientWidth, 0)
    expect(frame.style.width, '设备的整屏尺寸（变量），缩放靠 transform').toBe('var(--layout-screen-width)')
    expect(frame.style.height).toBe('var(--layout-screen-height)')

    // 点缩略图正中：落在卡片的链接里，不是 iframe——点缩略图就是点卡片
    const rect = frame.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    expect(hit, '点到的不是 iframe').not.toBe(frame)
    expect(hit?.closest('a'), '点到的是卡片的链接').toBe(cards[0])

    // 键盘：预览里有可聚焦的链接和按钮（这里放两个进去），Tab 却直接从这张卡片到下一张卡片，不会钻进缩略图里
    await expect.poll(() => frame.contentDocument?.readyState, LAZY_WAIT).toBe('complete')
    frame.contentDocument!.body.innerHTML = '<a href="#top">链接</a><button type="button">按钮</button>'
    cards[0]!.focus()
    await userEvent.tab()
    expect(document.activeElement, '下一个焦点是下一张卡片，不是缩略图里的链接和按钮').toBe(cards[1])
  })
})

// 缩略图排队加载：真实的 load 事件被拦住，名额的归还全由用例手动发的 load 事件决定
describe('页面总览：排队加载缩略图', () => {
  beforeEach(async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    holdLoadEvents()
  })

  it('同时加载的不超过 2 张：第三张要等前面有一张 load 了才挂载', async () => {
    const io = stubIntersectionObserver()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const [first, second, third] = overviewCards() as [HTMLAnchorElement, HTMLAnchorElement, HTMLAnchorElement]
    await io.enter(first)
    await io.enter(second)
    await io.enter(third)
    await expect.poll(() => Boolean(frameOf(first) && frameOf(second)), LAZY_WAIT).toBe(true)
    await twoFrames()
    expect(frameOf(third), '两个名额都占着，第三张排队').toBeNull()

    frameOf(first)!.dispatchEvent(new Event('load'))
    await expect.poll(() => frameOf(third), LAZY_WAIT).not.toBeNull()
  })

  // 没有这一条，用户在缩略图还在加载时点进一张卡片、再回到总览，名额永远还不回来，之后一张缩略图都挂不上
  it('离开总览页时归还名额：两张还在加载的缩略图被卸载后，再进总览页，缩略图照常挂载', async () => {
    const io = stubIntersectionObserver()
    const before = await renderAt('/pages')
    await expect.element(before.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const oldCards = overviewCards()
    await io.enter(oldCards[0]!)
    await io.enter(oldCards[1]!)
    await expect.poll(() => Boolean(frameOf(oldCards[0]!) && frameOf(oldCards[1]!)), LAZY_WAIT).toBe(true) // 两个名额都占着，load 被拦住没有归还
    await before.unmount()

    const after = await renderAt('/pages')
    await expect.element(after.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const cards = overviewCards()
    await io.enter(cards[0]!)
    await io.enter(cards[1]!)
    await expect.poll(() => Boolean(frameOf(cards[0]!) && frameOf(cards[1]!)), LAZY_WAIT).toBe(true)
  })
})

describe('createLoadQueue', () => {
  it('有空位就立刻开始；同时在加载的不超过 limit，多出来的按先后顺序排队，前面的释放了才轮到', () => {
    const queue = createLoadQueue(2)
    const started: string[] = []
    const releases = ['a', 'b', 'c', 'd'].map((name) => queue.enqueue(() => started.push(name)))
    expect(started, '前两个立刻开始').toEqual(['a', 'b'])
    releases[1]!()
    expect(started, 'b 释放，轮到 c').toEqual(['a', 'b', 'c'])
    releases[0]!()
    expect(started, 'a 释放，轮到 d').toEqual(['a', 'b', 'c', 'd'])
  })

  it('还没轮到就释放等于取消排队：不占名额，也不会开始', () => {
    const queue = createLoadQueue(1)
    const started: string[] = []
    const releaseA = queue.enqueue(() => started.push('a'))
    const releaseB = queue.enqueue(() => started.push('b'))
    queue.enqueue(() => started.push('c'))
    releaseB() // b 取消排队
    releaseA()
    expect(started, 'a 释放后直接轮到 c，b 被跳过').toEqual(['a', 'c'])
  })

  it('释放函数可以重复调用，只有第一次生效：不会多让出名额', () => {
    const queue = createLoadQueue(1)
    const started: string[] = []
    const releaseA = queue.enqueue(() => started.push('a'))
    queue.enqueue(() => started.push('b'))
    queue.enqueue(() => started.push('c'))
    releaseA()
    releaseA()
    releaseA()
    expect(started, '只让出一个名额，c 还在排队').toEqual(['a', 'b'])
  })
})

describe('页面总览：深色外壳', () => {
  it('缩略图的舞台仍是浅色（组件第一期只有浅色，预览里的页面也是浅色的）', async () => {
    withoutPreviewFrames()
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(getComputedStyle(document.body).backgroundColor, '前提：外壳确实是深色').toBe('rgb(0, 0, 0)')
    expect(getComputedStyle(thumbOf(overviewCards()[0]!)).backgroundColor).toBe('rgb(255, 255, 255)')
  })
})

describe('页面预览页：套着新外壳', () => {
  it('目录里「全部页面」不高亮、当前页高亮；栏目标签仍是当前栏目；标题与副标题用文档站的标题样式', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const entry = allPageNav[0]!
    const screen = await renderAt(`/pages/${entry.id}`)
    await expect.element(screen.getByRole('heading', { level: 1, name: entry.title })).toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: '页面目录' })
    await expect.element(nav.getByRole('link', { name: '全部页面' })).not.toHaveAttribute('aria-current')
    expect(nav.element().querySelector('[aria-current="page"]')?.getAttribute('href'), '当前页在目录里高亮').toBe(`/pages/${entry.id}`)
    await expect.element(screen.getByRole('navigation', { name: '栏目' }).getByRole('link', { name: '页面' })).toHaveAttribute('aria-current', 'true')

    const article = document.querySelector('[data-docs-article]')!
    expect(typographyOf(article.querySelector('h1')!), '标题与「全部页面」同一套').toEqual(typographyOfClass('h1', 'docs-text-h1 docs-fg'))
    expect(typographyOf(article.querySelector('header > p')!), '副标题与总览页的导语同一套间距').toEqual(typographyOfClass('p', 'docs-page-lead docs-text-nav docs-fg-muted'))
  })
})
