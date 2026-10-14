// 页面总览（方案 §7.1）：每个页面一张卡片（缩小的实时预览 + 标题、id、状态数、骨架类型），点击进入预览页。
// 第一个 describe 是简报的用例（进入视口后等缩略图用共享的 LAZY_WAIT）；后面几个是补的：不存在的页面外壳照常（评审重点 5）、
// 卡片的内容与共用的网格类、左侧目录的「总览 > 全部页面」与栏目标签、缩略图的缩放（按卡片宽度算、第一次绘制就是最终高度）、
// 缩略图 iframe 进入视口才挂载并且不可聚焦不可点、排队加载（全站共用一个预览队列，同时加载的有上限，见 src/hooks/usePreviewLoadSlot.ts；
// 队列本身的逻辑在 test/load-queue.test.ts，与组件页示例预览共用的用例在 preview-load-queue.test.tsx）、深色外壳里缩略图框是深色舞台（设计负责人
// 2026-09-30 看过深色外壳之后的决定，原来是一整块白色）、预览页套在新外壳里的标题样式与舞台。
//
// 每张缩略图都是一个完整的预览应用（开发服务器上一次要请求近千个模块），本文件不加载真实的预览：不需要缩略图的用例用
// withoutPreviewFrames() 让它们永远不挂载；需要 iframe 存在的用例，iframe 一律改指到 about:blank（lightPreviewFrames，原来的地址记在
// data-preview-src 里）。缩略图里的预览真能渲染出页面，靠 preview-rendering.test.tsx（预览入口本身）与人工在真实浏览器里的核对。
import { Suspense, lazy } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allPageNav, TEMPLATE_TYPE_LABELS } from '../../src/data/pages.js'
import { MAX_LOADING_PREVIEWS } from '../../src/hooks/usePreviewLoadSlot.js'
import { PagesOverview } from '../../src/pages/pages/PagesOverview.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'
import { holdLoadEvents, lightPreviewFrames } from './preview-frames.js'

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
    // 接手 T2（设计负责人 2026-09-30 决定 D-7）：缩略图里按 layout.screen 设尺寸的 iframe（缩放靠 transform，offsetWidth/offsetHeight 是缩放前的布局尺寸）是整屏 390×844
    const thumbFrame = cards[0]!.querySelector('iframe')!
    expect([thumbFrame.offsetWidth, thumbFrame.offsetHeight], '缩略图 iframe 缩放前是整屏 390×844（layout.screen，D-7）').toEqual([390, 844])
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
      // 状态数含默认状态（最终评审 O4）：与预览页「状态」下拉里的项数一致（「默认」加每个命名状态）。原来不含，首页卡片写「0 个状态」
      expect(card.lastElementChild?.textContent, `${entry.id} 的状态数与骨架类型`).toBe(`${entry.stateCount + 1} 个状态 · ${label}`)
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

  // 设计负责人 2026-10-13：缩略图里的整页预览外面加了手机外壳（@ddmc-ds/ui/device-shell），外壳与页面一起缩放。这条原来是「缩略图高度 = 整屏高度 × 卡片宽 / 设备宽」
  // （iframe 铺满边框以内，缩放比 = 缩略图内宽 / 设备宽）；现在缩放的是整个外壳：缩放比 = 缩略图边框、留白以内的宽度 / 外壳宽（含两侧侧键），
  // 缩略图高度 = 外壳高 × 缩放比 + 上下留白与边框。外壳的宽高用 offsetWidth/offsetHeight 量（缩放前的布局尺寸）
  it('缩略图高度 = 外壳高度 × 缩放比 + 上下留白与边框，缩放比 = 缩略图内容宽 / 外壳宽，按卡片实际宽度算：窗口宽度变了，跟着重新算', async () => {
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const thumb = thumbOf(overviewCards()[0]!)
    const shell = thumb.querySelector<HTMLElement>('[data-ddmc-device-shell]')
    expect(shell, '缩略图里有手机外壳').not.toBeNull()
    const screenWidth = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--layout-screen-width'))
    expect(shell!.offsetWidth, '前提：外壳比屏幕宽（量到的是缩放前的外壳）').toBeGreaterThan(screenWidth)
    const style = getComputedStyle(thumb)
    const paddingX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
    const paddingY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    const heightMatches = () => {
      const scale = (thumb.clientWidth - paddingX) / shell!.offsetWidth
      const border = thumb.offsetHeight - thumb.clientHeight
      return Math.abs(thumb.getBoundingClientRect().height - (shell!.offsetHeight * scale + paddingY + border)) <= 1
    }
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
    // 设计负责人 2026-10-14 起地址多一个 shell=1（缩略图在手机外壳的屏幕里，iframe 里的页面按它隐藏状态栏自己画的灵动岛），原来是 `/preview.html?kind=page&id=${entry.id}`
    expect(frame.dataset.previewSrc, '默认状态：地址里没有 state').toBe(`/preview.html?kind=page&id=${entry.id}&shell=1`)
    expect(frame.tabIndex, 'tabindex=-1：Tab 不会停在它上面').toBe(-1)
    expect(frame.getAttribute('aria-hidden'), '缩略图只是装饰，名称就在旁边').toBe('true')
    expect(getComputedStyle(frame).pointerEvents).toBe('none')

    // 设计负责人 2026-10-13 起 iframe 在手机外壳的屏幕里，外壳与页面一起缩放。这里原来断言「iframe 在页面上从缩略图（边框以内）的左上角开始，宽度正好是缩略图的内宽」；
    // 现在：iframe 正好铺满外壳的屏幕（左上角对齐、同宽同高），外壳的宽度正好是缩略图边框、留白以内的宽度
    const thumb = thumbOf(cards[0]!)
    const shell = thumb.querySelector<HTMLElement>('[data-ddmc-device-shell]')!
    const screenRect = shell.querySelector('[data-part="screen"]')!.getBoundingClientRect()
    const frameRect = frame.getBoundingClientRect()
    expect(frameRect.left).toBeCloseTo(screenRect.left, 0)
    expect(frameRect.top).toBeCloseTo(screenRect.top, 0)
    expect(frameRect.width).toBeCloseTo(screenRect.width, 0)
    expect(frameRect.height).toBeCloseTo(screenRect.height, 0)
    const thumbStyle = getComputedStyle(thumb)
    expect(shell.getBoundingClientRect().width).toBeCloseTo(thumb.clientWidth - parseFloat(thumbStyle.paddingLeft) - parseFloat(thumbStyle.paddingRight), 0)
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
    cleanups.push(holdLoadEvents())
  })

  // 上限取自 MAX_LOADING_PREVIEWS（最终评审 O10）：usePreviewLoadSlot.ts 的维护规则说「接近请求上限时降到 1」，这里写死 2 的话，
  // 按规则调低上限反而让这条用例无关地变红
  it(`同时加载的不超过 ${MAX_LOADING_PREVIEWS} 张：再多一张要等前面有一张 load 了才挂载`, async () => {
    const io = stubIntersectionObserver()
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length, '前提：卡片比名额多').toBeGreaterThan(MAX_LOADING_PREVIEWS)
    const loading = cards.slice(0, MAX_LOADING_PREVIEWS)
    const waiting = cards[MAX_LOADING_PREVIEWS]!
    for (const card of [...loading, waiting]) await io.enter(card)
    await expect.poll(() => loading.every((card) => frameOf(card)), LAZY_WAIT).toBe(true)
    await twoFrames()
    expect(frameOf(waiting), '名额都占着，多出来的这一张排队').toBeNull()

    frameOf(loading[0]!)!.dispatchEvent(new Event('load'))
    await expect.poll(() => frameOf(waiting), LAZY_WAIT).not.toBeNull()
  })

  // 没有这一条，用户在缩略图还在加载时点进一张卡片、再回到总览，名额永远还不回来，之后一张缩略图都挂不上
  it(`离开总览页时归还名额：${MAX_LOADING_PREVIEWS} 张还在加载的缩略图被卸载后，再进总览页，缩略图照常挂载`, async () => {
    const io = stubIntersectionObserver()
    const before = await renderAt('/pages')
    await expect.element(before.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const oldLoading = overviewCards().slice(0, MAX_LOADING_PREVIEWS)
    for (const card of oldLoading) await io.enter(card)
    await expect.poll(() => oldLoading.every((card) => frameOf(card)), LAZY_WAIT).toBe(true) // 名额都占着，load 被拦住没有归还
    await before.unmount()

    const after = await renderAt('/pages')
    await expect.element(after.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    const loading = overviewCards().slice(0, MAX_LOADING_PREVIEWS)
    for (const card of loading) await io.enter(card)
    await expect.poll(() => loading.every((card) => frameOf(card)), LAZY_WAIT).toBe(true)
  })
})

// 设计负责人 2026-09-30 看过深色外壳之后的决定（这条断言的改动经他授权）：组件第一期只有浅色，深色外壳里缩略图框（页面预览还没加载好的时候露出来的舞台）原来是
// 一整块白色，现在是深色的预览舞台（docs.color.preview-stage）；页面预览本身是浅色的，画在自己的浅色画布上。
// 组件暗黑模式 D5 改了最后一条：页面预览跟着外壳变深，画布是跟着主题的 docs.color.preview-canvas（深色 #0C0C0C，D5 评审裁定）。原来断言画布是白色，用例名原来是
// 「……挂载以后的页面预览带浅色画布……」
// 设计负责人 2026-10-13 要求去掉深色画布的黑色底，取代 D5 评审的裁定：画布与舞台同色（深色 #1A1A1A），用例名原来是「……画在跟着主题变深的画布上……」，
// 画布的断言原来是 rgb(12, 12, 12)。页面预览是整页，骨架自己画页面底 #0C0C0C（页面本身），不在这里断言
describe('页面总览：深色外壳', () => {
  it('缩略图框是深色的预览舞台（不再是一整块白色）；挂载以后的页面预览画在与舞台同色的画布上（没有另一块黑色底），框带 1px 边框与圆角', async () => {
    const io = stubIntersectionObserver()
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: '深色' }).click()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(getComputedStyle(document.body).backgroundColor, '前提：外壳确实是深色').toBe('rgb(0, 0, 0)')
    const card = overviewCards()[0]!
    const thumb = thumbOf(card)
    expect(getComputedStyle(thumb).backgroundColor, '没挂载页面预览时露出来的舞台是深色').toBe('rgb(26, 26, 26)')
    expect(getComputedStyle(thumb).borderTopWidth).toBe('1px')
    expect(getComputedStyle(thumb).overflow, '圆角要裁住缩放后的页面预览').toBe('hidden')

    await io.enter(card)
    await expect.poll(() => frameOf(card), LAZY_WAIT).not.toBeNull()
    expect(getComputedStyle(frameOf(card)!).backgroundColor, '页面预览画在与舞台同色的画布上（设计负责人 2026-10-13：去掉深色画布的黑色底）').toBe('rgb(26, 26, 26)')
    expect(getComputedStyle(frameOf(card)!).backgroundColor, '画布与缩略图框的舞台同色').toBe(getComputedStyle(thumb).backgroundColor)
  })

  it('浅色外壳里缩略图框是白色（对照）', async () => {
    withoutPreviewFrames()
    await page.viewport(DESKTOP.width, DESKTOP.height)
    const screen = await renderAt('/pages')
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部页面' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: '浅色' }).click()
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
    // 最终评审 O4：总览卡片上的状态数（含默认状态）就是这里「状态」下拉的项数
    expect(article.querySelectorAll('select option'), '状态下拉：「默认」加每个命名状态').toHaveLength(entry.stateCount + 1)
    expect(typographyOf(article.querySelector('h1')!), '标题与「全部页面」同一套').toEqual(typographyOfClass('h1', 'docs-text-h1 docs-fg'))
    expect(typographyOf(article.querySelector('header > p')!), '副标题与总览页的导语同一套间距').toEqual(typographyOfClass('p', 'docs-page-lead docs-text-nav docs-fg-muted'))
  })

  // 设计负责人 2026-09-30 看过深色外壳之后的决定：预览页里设备框外面的一圈是预览舞台（浅色白、深色 #1A1A1A），设备框（浅色画布、圆角）居中；
  // iframe 自己没有边框，内容宽度就是设备宽度（原来 iframe 自带的 1px 边框把内容压窄两个像素，当时的设备宽度 375 只剩 373）。尺寸来自 layout.screen。
  // 设备框原来还有 1px 边框，与组件页共用同一个设备框（.docs-preview-device），设计负责人 2026-10-09 要求去掉描边，这里一并没有了。
  // 组件暗黑模式 D5 改：设备框的画布跟着主题（docs.color.preview-canvas，浅色白、深色 #0C0C0C），原来两个主题都断言白色；用例名原来是「……设备框是浅色画布……」
  // 设计负责人 2026-10-13 要求去掉深色画布的黑色底，取代 D5 评审的裁定：深色画布与舞台同色（#1A1A1A），两个主题下画布都等于舞台
  describe.each([
    ['light', 'rgb(255, 255, 255)', 'rgb(255, 255, 255)'],
    ['dark', 'rgb(26, 26, 26)', 'rgb(26, 26, 26)'],
  ] as const)('%s 主题下的舞台与设备框', (theme, stageColor, canvasColor) => {
    it('舞台是预览舞台色，设备框是与舞台同色的画布、没有描边、带圆角，iframe 保持设备整宽整高', async () => {
      await page.viewport(DESKTOP.width, DESKTOP.height)
      const entry = allPageNav[0]!
      const screen = await renderAt(`/pages/${entry.id}`)
      await screen.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
      const frame = screen.getByTitle('页面预览')
      await expect.element(frame).toBeInTheDocument()
      const iframe = frame.element() as HTMLIFrameElement
      const stage = iframe.closest('.docs-page-frame') as HTMLElement
      const device = iframe.closest('.docs-preview-device') as HTMLElement
      const root = getComputedStyle(document.documentElement)

      expect(getComputedStyle(stage).backgroundColor, '舞台').toBe(stageColor)
      expect(getComputedStyle(stage).borderTopWidth, '舞台的边框').toBe('1px')
      expect(getComputedStyle(device).backgroundColor, '设备框的画布（与舞台同色）').toBe(canvasColor)
      expect(getComputedStyle(device).backgroundColor, '设备框的画布等于舞台（看不出设备框的边界）').toBe(getComputedStyle(stage).backgroundColor)
      expect(getComputedStyle(device).borderTopWidth, '设备框没有描边（设计负责人 2026-10-09）').toBe('0px')
      expect(getComputedStyle(device).borderTopLeftRadius, '设备框的圆角是 --radius-12').toBe(root.getPropertyValue('--radius-12').trim())
      expect(getComputedStyle(iframe).borderTopWidth, 'iframe 自己没有边框').toBe('0px')
      expect(iframe.clientWidth, 'iframe 内容宽度是 layout.screen.width').toBe(parseFloat(root.getPropertyValue('--layout-screen-width')))
      expect(iframe.clientHeight, 'iframe 内容高度是 layout.screen.height').toBe(parseFloat(root.getPropertyValue('--layout-screen-height')))
      // 设备框在舞台里居中（宽度放得下的时候）
      const stageBox = stage.getBoundingClientRect()
      const deviceBox = device.getBoundingClientRect()
      expect(deviceBox.left - stageBox.left, '设备框在舞台里居中').toBeCloseTo(stageBox.right - deviceBox.right, 0)
    })
  })
})
