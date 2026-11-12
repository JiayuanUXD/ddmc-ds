// 锚点（跟进计划 F4：设计负责人 2026-09-30 决定 D3 + 遗留 L39；补充说明 task-F4-notes.md 裁定 1–5）：
// - 本页目录点击用路由把 hash 写进地址（replace：不新增历史记录、外壳不重新挂载），刷新（重新打开这个地址）后停在原处；
// - 二、三级标题悬停或聚焦时显示 # 链接：真实的 <a href="#slug">，可访问名称「链接到本节：<标题文字>」，Tab 可达，点它与点目录一样；
// - 标题 id 稳定：指南在构建期按标题文字生成 slug，与运行时用的是同一个函数；1280 以下没有本页目录时 id 也在，#slug 深链接能跳；
// - 指南里的站内链接走路由（不整页刷新），带 hash 的跳过去后定位到目标；外链原样；
// - 锚点定位在目标出现之后、版面再变（本页目录出现把正文挤窄、上面的内容后到）时重新定位，用户自己滚动以后不再拉回
//   （根治 component-page.test.tsx「后退到 #tokens」的偶发失败，见 F2 报告 §10-1 的诊断）。
import type { ComponentType } from 'react'
import { useState } from 'react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import type { NavigateFunction } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { loadGuide } from '../../src/data/guides.js'
import { DocsHeading } from '../../src/layout/DocsHeading.js'
import { createSlugger } from '../../src/layout/heading-slug.js'
import { Shell } from '../../src/layout/Shell.js'
import { PIN_SETTLE_MS } from '../../src/layout/useHashScroll.js'
import { GuidePage } from '../../src/pages/guides/GuidePage.js'
import { LAZY_WAIT } from './lazy-wait.js'

function LocationProbe() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.hash}</output>
}

let navigateHandle: NavigateFunction | undefined
function NavigateProbe() {
  navigateHandle = useNavigate()
  return null
}

function renderAt(entries: string[]) {
  return render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <App />
      <LocationProbe />
      <NavigateProbe />
    </MemoryRouter>,
  )
}

/** 元素的顶边正好在吸顶的顶部栏下沿（scroll-margin-top 就是顶部栏高度）：锚点定位到了 */
function atHeaderOffset(id: string): boolean {
  const target = document.getElementById(id)
  const header = document.querySelector('.docs-header')
  return !!target && !!header && Math.abs(target.getBoundingClientRect().top - header.getBoundingClientRect().bottom) <= 1
}

/** 滚到了目标：顶边在顶部栏下沿；或者目标太靠近页面末尾、顶不上去——页面已经滚到底（确实滚过）、目标露在顶部栏下面 */
function scrolledTo(id: string): boolean {
  if (atHeaderOffset(id)) return true
  const target = document.getElementById(id)
  const header = document.querySelector('.docs-header')
  if (!target || !header) return false
  const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
  const top = target.getBoundingClientRect().top
  return atBottom && top >= header.getBoundingClientRect().bottom - 1 && top < window.innerHeight
}

const headingText = (heading: Element) => heading.textContent?.trim() ?? ''
const proseHeadings = () => [...document.querySelectorAll<HTMLHeadingElement>('[data-docs-article] .docs-prose h2, [data-docs-article] .docs-prose h3')]

beforeEach(async () => {
  await page.viewport(1280, 960)
})

afterEach(async () => {
  document.documentElement.style.removeProperty('overflow-anchor')
  window.scrollTo(0, 0)
  await page.viewport(1280, 960)
})

describe('本页目录点击写入地址（裁定 1）', () => {
  it('Button 页点目录里的「API 参考」：地址变成 #api（replace，后退回到上一页而不是 #api 之前的 Button），外壳是同一个，滚到顶部栏下沿', async () => {
    // 执行机忙时（2026-10-15 本机负载均值约 70～120 实测）这条要的时间大头在三处：组件页真实的示例加载 6～9 秒、一次 userEvent.click
    // 5 到 11 秒以上、后退到按需加载的组件总览要 3～7 秒，加起来超过 15 秒的用例时限（等 #api、等后退、点击超时、整条超时，几种报错都是它）。
    // 后两处与要验证的事无关，所以点目录项不经过 Playwright（见下面 clickTocLink），上一页用未找到页（/no-such-page；原来用首页，首页已改成跳到「简介」）：它在首屏包里，不用按需下载
    // （路由切换是过渡更新，要去的页面下载完之前地址不会变）。
    const screen = await renderAt(['/no-such-page', '/components/Button'])
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.poll(() => toc.element().querySelector('a[href="#api"]'), LAZY_WAIT).not.toBeNull()
    const header = document.querySelector('.docs-header')
    // 目录项用页面里的 click() 点（外壳 onClick 拦的就是这个 click 事件），不用 userEvent.click：后者要走「浏览器 → Vitest 主进程 →
    // Playwright → 浏览器」一圈，忙时这一圈会整段卡住（Playwright 光是找到这个链接就等了好几秒，同一时刻别的测试文件的命令一起卡住，
    // 页面里的计时器照常走）。真实的鼠标点目录项由下一条「刷新后停在原处」覆盖（指南页，轻得多）。
    const clickTocLink = (hash: string) => toc.element().querySelector<HTMLAnchorElement>(`a[href="${hash}"]`)!.click()
    clickTocLink('#api')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button#api')
    await expect.poll(() => atHeaderOffset('api'), LAZY_WAIT).toBe(true)
    expect(document.querySelector('.docs-header'), '没有整页跳转：外壳还是原来那个').toBe(header)
    await expect.poll(() => toc.element().querySelector('a[aria-current="location"]')?.getAttribute('href')).toBe('#api')

    // 再点一项：仍然是替换，不叠历史
    clickTocLink('#tokens')
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/components/Button#tokens')
    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/no-such-page$/)
  })

  it('刷新后停在原处：重新打开点目录得到的地址（/guides/getting-started#状态标记），内容到齐后滚到那个标题', async () => {
    const first = await renderAt(['/guides/getting-started'])
    const toc = first.getByRole('navigation', { name: '本页目录' })
    await expect.poll(() => toc.element().querySelectorAll('a').length, LAZY_WAIT).toBeGreaterThan(2)
    const link = [...toc.element().querySelectorAll<HTMLAnchorElement>('a')].find((a) => a.textContent === '状态标记')!
    await userEvent.click(link)
    await expect.element(first.getByTestId('location')).toHaveTextContent('/guides/getting-started#状态标记')
    const address = first.getByTestId('location').element().textContent!
    await first.unmount()
    window.scrollTo(0, 0)

    await renderAt([address])
    await expect.poll(() => scrolledTo('状态标记'), LAZY_WAIT).toBe(true)
  })
})

describe('标题的 # 锚点链接（裁定 2）', () => {
  it('指南的二级标题：链接是 <a href="#slug">，名称「链接到本节：<标题>」，标题自己的名称不带它；平时看不见，悬停标题或聚焦链接时显示', async () => {
    const screen = await renderAt(['/guides/getting-started'])
    const heading = screen.getByRole('heading', { level: 2, name: '组件页的六节', exact: true })
    await expect.element(heading).toBeInTheDocument()
    const anchor = screen.getByRole('link', { name: '链接到本节：组件页的六节', exact: true })
    await expect.element(anchor).toHaveAttribute('href', '#组件页的六节')
    expect(heading.element().contains(anchor.element()), '链接在标题里').toBe(true)
    expect(headingText(heading.element()), '标题的文字不带 #（目录、搜索都用它）').toBe('组件页的六节')

    const opacity = () => getComputedStyle(anchor.element()).opacity
    // 颜色是次级色（与「本页目录」标题一样），不是正文链接的品牌绿：指南正文里的链接规则（.docs-prose a）不该盖过它。
    // 「本页目录」比正文的标题晚出现：正文到齐后，目录在下一帧才按标题建出来（Toc.tsx：MutationObserver → requestAnimationFrame），
    // 执行机忙时帧排得慢，标题出现了紧接着去读目录标题会读到 null（2026-10-14 main 流水线 725677）。等它出现再读
    await expect.poll(() => document.querySelector('.docs-toc-title'), LAZY_WAIT).not.toBeNull()
    const muted = getComputedStyle(document.querySelector('.docs-toc-title')!).color
    expect(getComputedStyle(anchor.element()).color).toBe(muted)
    expect(opacity(), '平时看不见').toBe('0')
    await userEvent.hover(heading.element())
    await expect.poll(opacity).toBe('1')
    await userEvent.unhover(heading.element())
    await expect.poll(opacity).toBe('0')
    ;(anchor.element() as HTMLElement).focus()
    await expect.poll(opacity, { message: '键盘聚焦时也显示' }).toBe('1')
  })

  it('键盘 Tab 可达：从一个标题的锚点按 Tab 到下一个标题的锚点（中间没有别的可聚焦元素）', async () => {
    const screen = await renderAt(['/guides/getting-started'])
    await expect.element(screen.getByRole('link', { name: '链接到本节：深浅色' })).toBeInTheDocument()
    const first = screen.getByRole('link', { name: '链接到本节：组件页的六节' }).element() as HTMLElement
    const second = screen.getByRole('link', { name: '链接到本节：状态标记' }).element() as HTMLElement
    first.focus()
    await userEvent.keyboard('{Tab}')
    expect(document.activeElement).toBe(second)
  })

  it('点锚点与点目录一样：地址写入 hash（replace），滚到这个标题', async () => {
    const screen = await renderAt(['/guides/tokens', '/guides/getting-started'])
    const anchor = screen.getByRole('link', { name: '链接到本节：深浅色' })
    await expect.element(anchor).toBeInTheDocument()
    await userEvent.hover(screen.getByRole('heading', { level: 2, name: '深浅色' }).element())
    await userEvent.click(anchor.element())
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/guides/getting-started#深浅色')
    await expect.poll(() => scrolledTo('深浅色'), LAZY_WAIT).toBe(true)
    navigateHandle!(-1)
    await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/guides\/tokens$/)
  })

  it('组件页：各节标题（React 渲染的）与使用规则里的标题（rules.md 渲染的）都有锚点链接，指向自己的 id', async () => {
    const screen = await renderAt(['/components/Button'])
    await expect.element(screen.getByRole('heading', { level: 2, name: '设计变量', exact: true })).toBeInTheDocument()
    await expect.poll(() => document.querySelector('#rules ~ .docs-prose h3'), LAZY_WAIT).not.toBeNull()
    for (const id of ['usage', 'examples', 'rules', 'api', 'api-props', 'tokens']) {
      const heading = document.getElementById(id)!
      const anchor = heading.querySelector('a')
      expect(anchor?.getAttribute('href'), `#${id} 的锚点`).toBe(`#${id}`)
      expect(anchor?.getAttribute('aria-label')).toBe(`链接到本节：${headingText(heading)}`)
    }
    const ruleHeading = document.querySelector<HTMLElement>('#rules ~ .docs-prose h3')!
    await expect
      .element(screen.getByRole('link', { name: `链接到本节：${headingText(ruleHeading)}`, exact: true }))
      .toHaveAttribute('href', `#${ruleHeading.id}`)
    await expect.element(screen.getByRole('heading', { level: 3, name: headingText(ruleHeading), exact: true })).toBeInTheDocument()
  })
})

describe('标题 id 稳定（裁定 3）', () => {
  it.each(['getting-started', 'tokens', 'page-config', 'figma-writeback'])('指南 %s：二、三级标题的 id 就是同一个函数按标题文字算出来的（构建期与运行时一致）', async (slug) => {
    await renderAt([`/guides/${slug}`])
    await expect.poll(() => proseHeadings().length, LAZY_WAIT).toBeGreaterThan(1)
    const headings = proseHeadings()
    const slugger = createSlugger()
    expect(headings.map((h) => h.id)).toEqual(headings.map((h) => slugger(headingText(h))))
  })

  it('figma-writeback：带编号、标点的标题去掉标点，空白转 -', async () => {
    await renderAt(['/guides/figma-writeback'])
    await expect.poll(() => proseHeadings().length, LAZY_WAIT).toBeGreaterThan(1)
    const ids = proseHeadings().map((h) => h.id)
    expect(ids).toContain('81-从-figma-导出变量')
    expect(ids).toContain('7-验证清单对照总体方案-46')
  })

  it('1280 以下（没有本页目录）：指南、设计变量页、组件页的标题照样有 id；打开 #slug 能跳过去', async () => {
    await page.viewport(1024, 800)
    const guide = await renderAt(['/guides/getting-started#组件页的六节'])
    await expect.poll(() => proseHeadings().length, LAZY_WAIT).toBeGreaterThan(1)
    expect(document.querySelector('nav[aria-label="本页目录"]'), '前提：1024 宽没有本页目录').toBeNull()
    expect(proseHeadings().map((h) => h.id)).toEqual(['栏目', '组件页的六节', '状态标记', '深浅色'])
    await expect.poll(() => atHeaderOffset('组件页的六节'), LAZY_WAIT).toBe(true)
    await guide.unmount()

    const tokens = await renderAt(['/tokens/color#渐变'])
    await expect.poll(() => document.getElementById('原始色板'), LAZY_WAIT).not.toBeNull()
    expect([...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.id)).toEqual(['语义色', '渐变', '原始色板'])
    await expect.poll(() => atHeaderOffset('渐变'), LAZY_WAIT).toBe(true)
    await tokens.unmount()

    await renderAt(['/coverage'])
    await expect.poll(() => document.querySelectorAll('[data-docs-article] h2').length, LAZY_WAIT).toBeGreaterThan(2)
    for (const h of document.querySelectorAll('[data-docs-article] h2')) expect(h.id, headingText(h)).not.toBe('')
  })

  // 原来还查「设计变量 · 组件值」页（几十个分组标题），该页 2026-10-09 舍弃，从列表里去掉
  it('同一页的 id 不重复：设计变量的普查与覆盖页与覆盖率页', async () => {
    for (const path of ['/tokens/coverage', '/coverage']) {
      const screen = await renderAt([path])
      await expect.poll(() => document.querySelectorAll('[data-docs-article] h2').length, LAZY_WAIT).toBeGreaterThan(2)
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id)
      const dup = ids.filter((id, i) => ids.indexOf(id) !== i)
      expect(dup, `${path} 里重复的 id`).toEqual([])
      expect([...document.querySelectorAll('[data-docs-article] h2')].every((h) => h.id !== '' && !h.id.startsWith('toc-')), `${path} 的标题 id 不再是位置序号`).toBe(true)
      await screen.unmount()
    }
  })
})

describe('标题 id 去重（F4 评审 Minor 3）', () => {
  it('DocsHeading 不传 id：同一页里重名的标题与构建期同一规则去重（第一个不加序号，之后 -2、-3），锚点链接跟着 id 走；已被别的元素占用的 id 让开', async () => {
    const screen = await render(
      <MemoryRouter>
        <p id="其它">已占用</p>
        <DocsHeading level={2}>参数</DocsHeading>
        <DocsHeading level={3}>参数</DocsHeading>
        <DocsHeading level={2}>参数</DocsHeading>
        <DocsHeading level={2}>其它</DocsHeading>
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { name: '其它' })).toBeInTheDocument()
    const headings = [...document.querySelectorAll('h2, h3')]
    expect(headings.map((h) => h.id)).toEqual(['参数', '参数-2', '参数-3', '其它-2'])
    expect(headings.map((h) => h.querySelector('a')?.getAttribute('href'))).toEqual(['#参数', '#参数-2', '#参数-3', '#其它-2'])
  })

  it('DocsHeading 后插到已有同名标题之前：按文档顺序整体重算（与构建期同一规则），不出现两个相同的 id；移除后顺延回来（F5 评审 Minor 1）', async () => {
    function Toggle() {
      const [early, setEarly] = useState(false)
      return (
        <MemoryRouter>
          <button type="button" onClick={() => setEarly((value) => !value)}>
            插入或移除
          </button>
          {early ? <DocsHeading level={2}>参数</DocsHeading> : null}
          <DocsHeading level={2}>参数</DocsHeading>
        </MemoryRouter>
      )
    }
    const screen = await render(<Toggle />)
    await expect.poll(() => [...document.querySelectorAll('h2')].map((h) => h.id)).toEqual(['参数'])
    await screen.getByRole('button', { name: '插入或移除' }).click()
    await expect.poll(() => document.querySelectorAll('h2').length).toBe(2)
    const headings = [...document.querySelectorAll('h2')]
    expect(headings.map((h) => h.id)).toEqual(['参数', '参数-2'])
    expect(headings.map((h) => h.querySelector('a')?.getAttribute('href'))).toEqual(['#参数', '#参数-2'])
    // 前面那个移除后，剩下的顺延回不带序号的 id
    await screen.getByRole('button', { name: '插入或移除' }).click()
    await expect.poll(() => [...document.querySelectorAll('h2')].map((h) => h.id)).toEqual(['参数'])
  })
})

/** 指南页换成夹具正文（test/fixtures/docs/guides/links.mdx，经同一套 MDX 插件编译）：路由仍是一篇真实指南的地址 */
const loadLinksFixture = async (): Promise<ComponentType> => (await import('../fixtures/docs/guides/links.mdx')).default
/** page-config 的地址上用夹具正文，别的指南照常加载真实正文（跳过去以后看真实的标题） */
const loadFixtureOnPageConfig = (slug: string) => (slug === 'page-config' ? loadLinksFixture() : loadGuide(slug))

function renderFixtureGuide() {
  return render(
    <MemoryRouter initialEntries={['/guides/getting-started']}>
      <Routes>
        <Route
          path="*"
          element={
            <Shell>
              <Routes>
                <Route path="/guides/:slug" element={<GuidePage load={loadLinksFixture} />} />
                <Route path="*" element={<p>别的页面</p>} />
              </Routes>
            </Shell>
          }
        />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  )
}

/** 记下一次点击最后有没有被拦下（路由的 Link 拦下就是 defaultPrevented）。在 window 的冒泡阶段（React 的处理之后）记录，
 * 然后自己拦下：没被路由接管的站内链接在测试里真的跳走的话，整个测试页面就没了 */
function recordClicks(): { prevented: boolean[]; dispose: () => void } {
  const prevented: boolean[] = []
  const onClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest?.('a')) return
    prevented.push(event.defaultPrevented)
    event.preventDefault()
  }
  window.addEventListener('click', onClick)
  return { prevented, dispose: () => window.removeEventListener('click', onClick) }
}

describe('指南里的链接（裁定 4）', () => {
  it.each([
    ['颜色变量', '/tokens/color'],
    ['相对链接到设计变量指南', '/guides/tokens'],
    ['文件名链接到页面配置指南', '/guides/page-config'],
    ['跳到外链一节', '/guides/getting-started#外链'],
  ])('站内链接「%s」走路由，不整页跳转：到 %s', async (name, to) => {
    const clicks = recordClicks()
    try {
      const screen = await renderFixtureGuide()
      const link = screen.getByRole('link', { name, exact: true })
      await expect.element(link).toBeInTheDocument()
      const header = document.querySelector('.docs-header')
      await userEvent.click(link.element())
      expect(clicks.prevented, '路由接管了这次点击').toEqual([true])
      await expect.element(screen.getByTestId('location')).toHaveTextContent(to)
      expect(document.querySelector('.docs-header')).toBe(header)
    } finally {
      clicks.dispose()
    }
  })

  it.each([
    ['预览页入口', '/preview.html'],
    ['许可声明文件', '/third-party-notices.txt'],
  ])('站内的非路由地址「%s」（%s）走原生链接，不交给路由（F4 评审 Minor 5）', async (name, href) => {
    const clicks = recordClicks()
    try {
      const screen = await renderFixtureGuide()
      const link = screen.getByRole('link', { name, exact: true })
      await expect.element(link).toHaveAttribute('href', href)
      await userEvent.click(link.element())
      expect(clicks.prevented, '路由没有拦下这次点击').toEqual([false])
      await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/guides\/getting-started$/)
    } finally {
      clicks.dispose()
    }
  })

  it('带 hash 的站内链接：跳到 /guides/getting-started#状态标记 后定位到那个标题', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/guides/page-config']}>
        <FixtureThenRealGuide />
        <LocationProbe />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: '快速上手的状态标记一节', exact: true })
    await expect.element(link).toBeInTheDocument()
    await userEvent.click(link.element())
    await expect.element(screen.getByTestId('location')).toHaveTextContent('/guides/getting-started#状态标记')
    await expect.poll(() => scrolledTo('状态标记'), LAZY_WAIT).toBe(true)
  })

  it('外链原样：地址不变、不走路由；夹具里重名的二级标题 id 加了序号', async () => {
    const clicks = recordClicks()
    try {
      const screen = await renderFixtureGuide()
      const link = screen.getByRole('link', { name: '示例网站' })
      await expect.element(link).toHaveAttribute('href', 'https://example.com/')
      expect(link.element().getAttribute('target')).toBeNull()
      await userEvent.click(link.element())
      expect(clicks.prevented, '外链不归路由管').toEqual([false])
      await expect.element(screen.getByTestId('location')).toHaveTextContent(/^\/guides\/getting-started$/)
      expect(proseHeadings().map((h) => h.id)).toEqual(['站内链接', '外链', '外链-2'])
    } finally {
      clicks.dispose()
    }
  })
})

/** 夹具正文只在 page-config 的地址上用；跳到别的指南后渲染真实的指南正文 */
function FixtureThenRealGuide() {
  return (
    <Routes>
      <Route
        path="*"
        element={
          <Shell>
            <Routes>
              <Route path="/guides/:slug" element={<GuidePage load={loadFixtureOnPageConfig} />} />
            </Routes>
          </Shell>
        }
      />
    </Routes>
  )
}

describe('锚点定位不怕版面后变（根治「后退到 #tokens」的偶发失败）', () => {
  /** 外壳 + 一段受控的正文：目标标题先出现，之后上面的内容才到（或正文变窄），模拟按需加载与本页目录出现 */
  function LateLayout({ grow }: { grow: number }) {
    return (
      <article>
        <div data-testid="above" style={{ height: grow }} />
        <h2 id="target">目标</h2>
        <div style={{ height: 3000 }} />
      </article>
    )
  }

  function renderLate() {
    let setGrow: (value: number) => void = () => {}
    function Host() {
      const [grow, set] = useState(100)
      setGrow = set
      return <LateLayout grow={grow} />
    }
    const screen = render(
      <MemoryRouter initialEntries={['/late#target']}>
        <Routes>
          <Route
            path="*"
            element={
              <Shell>
                <Host />
              </Shell>
            }
          />
        </Routes>
        <LocationProbe />
      </MemoryRouter>,
    )
    return { screen, grow: (value: number) => setGrow(value) }
  }

  // 浏览器的滚动锚定（overflow-anchor）通常会把位置补回来，F2 诊断里失败的那一次就是它没有补上；关掉它，等于每次都是那种情况
  it('目标出现、滚过去之后，上面的内容又变高（滚动锚定关掉）：重新定位到目标', async () => {
    document.documentElement.style.overflowAnchor = 'none'
    const { grow } = renderLate()
    await expect.poll(() => atHeaderOffset('target'), LAZY_WAIT).toBe(true)
    grow(900)
    await expect.poll(() => document.querySelector<HTMLElement>('[data-testid="above"]')!.offsetHeight).toBe(900)
    await expect.poll(() => atHeaderOffset('target'), LAZY_WAIT).toBe(true)
  })

  it('用户自己滚动之后不再拉回：滚轮滚走，再变版面，停在用户滚到的地方', async () => {
    document.documentElement.style.overflowAnchor = 'none'
    const { grow } = renderLate()
    await expect.poll(() => atHeaderOffset('target'), LAZY_WAIT).toBe(true)
    await userEvent.wheel(document.body, { delta: { y: -50 } })
    window.scrollTo(0, 0)
    await expect.poll(() => window.scrollY).toBe(0)
    grow(900)
    await expect.poll(() => document.querySelector<HTMLElement>('[data-testid="above"]')!.offsetHeight).toBe(900)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(window.scrollY, '用户滚走以后版面再变，不再拉回目标').toBe(0)
  })

  /** 等两帧：让 MutationObserver、ResizeObserver 排进来的那一次检查跑完 */
  const twoFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

  it('窗口失去焦点（焦点进了预览 iframe、切到别的窗口）就松开：之后版面再变，不再拉回（F4 评审 Minor 2）', async () => {
    document.documentElement.style.overflowAnchor = 'none'
    const { grow } = renderLate()
    await expect.poll(() => atHeaderOffset('target'), LAZY_WAIT).toBe(true)
    const scrollY = window.scrollY
    window.dispatchEvent(new FocusEvent('blur'))
    grow(900)
    await expect.poll(() => document.querySelector<HTMLElement>('[data-testid="above"]')!.offsetHeight).toBe(900)
    await twoFrames()
    expect(window.scrollY, '失去焦点以后不再钉住目标').toBe(scrollY)
    expect(atHeaderOffset('target')).toBe(false)
  })

  it(`版面稳定 PIN_SETTLE_MS（${PIN_SETTLE_MS} 毫秒）以后自动松开：再变版面不再拉回；稳定之前的变化照常重新定位（F4 评审 Minor 2）`, async () => {
    document.documentElement.style.overflowAnchor = 'none'
    const { grow } = renderLate()
    await expect.poll(() => atHeaderOffset('target'), LAZY_WAIT).toBe(true)
    const placedY = window.scrollY
    grow(400)
    await expect.poll(() => document.querySelector<HTMLElement>('[data-testid="above"]')!.offsetHeight).toBe(400)
    await expect.poll(() => window.scrollY, { message: '稳定之前的变化：重新定位（往下 300）' }).toBe(placedY + 300)
    expect(atHeaderOffset('target')).toBe(true)
    const scrollY = window.scrollY
    await new Promise<void>((resolve) => window.setTimeout(resolve, PIN_SETTLE_MS + 200))
    grow(900)
    await expect.poll(() => document.querySelector<HTMLElement>('[data-testid="above"]')!.offsetHeight).toBe(900)
    await twoFrames()
    expect(window.scrollY, '稳定以后不再钉住目标').toBe(scrollY)
  })

  it('程序滚动（不是锚点自己）之后同样不再拉回', async () => {
    document.documentElement.style.overflowAnchor = 'none'
    const { grow } = renderLate()
    await expect.poll(() => atHeaderOffset('target'), LAZY_WAIT).toBe(true)
    window.scrollTo(0, 0)
    await expect.poll(() => window.scrollY).toBe(0)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    grow(900)
    await expect.poll(() => document.querySelector<HTMLElement>('[data-testid="above"]')!.offsetHeight).toBe(900)
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(window.scrollY).toBe(0)
  })
})
