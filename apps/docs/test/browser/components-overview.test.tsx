// 组件总览（方案 §5.1）：四个分组、卡片缩略图来自第一个示例的截图基准图、本页目录列出分组。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { allContracts } from '../../src/data/contracts.js'
import { THEME_STORAGE_KEY } from '../../src/theme/theme.js'
import { resetThemeStoreForTests } from '../../src/theme/theme-store.js'
import { LAZY_WAIT } from './lazy-wait.js'

// 浏览器模式的默认视口只有 414 宽（窄屏：没有左侧目录与本页目录，本页目录要 ≥ 1280）；与 shell.test.tsx 一样先设成桌面宽度
beforeEach(async () => {
  await page.viewport(1280, 960)
})

// 有用例会改视口（看网格减列）、切深浅色，改完还原
afterEach(async () => {
  await page.viewport(1280, 960)
  window.localStorage.removeItem(THEME_STORAGE_KEY)
  delete document.documentElement.dataset.theme
  resetThemeStoreForTests()
})

function renderOverview() {
  return render(
    <MemoryRouter initialEntries={['/components']}>
      <App />
    </MemoryRouter>,
  )
}

const overviewCards = () => [...document.querySelectorAll<HTMLAnchorElement>('[data-docs-article] a.docs-overview-card')]

describe('组件总览', () => {
  it('四个分组；Button 卡片带缩略图并链接到详情页；组件栏目标签指向总览', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components']}>
        <App />
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const h2 = [...document.querySelectorAll('[data-docs-article] h2')].map((h) => h.textContent)
    expect(h2).toEqual(['基础组件', '业务组件', '楼层', '骨架'])

    // 按 href 在正文里定位卡片：左侧目录里也有指向 Button 的链接，按名称找会先命中目录
    const card = document.querySelector('[data-docs-article] a.docs-overview-card[href="/components/Button"]')!
    expect(card).not.toBeNull()
    const img = card.querySelector('img')!
    expect(img.getAttribute('src')).toMatch(/button-.+-chromium-darwin/)
    await expect.poll(() => img.complete && img.naturalWidth > 0, LAZY_WAIT).toBe(true)

    const tabs = screen.getByRole('navigation', { name: '栏目' })
    await expect.element(tabs.getByRole('link', { name: '组件' })).toHaveAttribute('href', '/components')
    await expect.element(screen.getByRole('navigation', { name: '本页目录' })).toBeInTheDocument()
  })

  it('每个契约恰好一张卡片：卡片数等于契约数，每个契约名各出现一次', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const hrefs = overviewCards().map((a) => a.getAttribute('href'))
    expect(hrefs.length, '卡片数应该等于契约数（分组漏了某个层的契约，它就会从「全部组件」里消失）').toBe(allContracts.length)
    for (const c of allContracts) expect(hrefs.filter((h) => h === `/components/${c.name}`), `${c.name} 应该恰好一张卡片`).toHaveLength(1)
  })

  it('每张卡片都有缩略图（地址非空、指向基准图）；缩略图是装饰图，alt 为空（名称就在旁边）', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    const cards = overviewCards()
    expect(cards.length).toBeGreaterThan(0)
    for (const card of cards) {
      const name = card.getAttribute('href')
      const img = card.querySelector('img')
      expect(img, `${name} 没有缩略图`).not.toBeNull()
      expect(img!.getAttribute('src'), `${name} 的缩略图地址是空的`).toBeTruthy()
      expect(img!.getAttribute('src'), `${name} 的缩略图不是基准图`).toMatch(/-chromium-darwin/)
      expect(img!.getAttribute('alt'), `${name} 的缩略图 alt 应该为空：旁边就是名称，重复会让链接的可访问名称变成「按钮示例截图 按钮 Button」`).toBe('')
    }
  })

  it('草稿组件的卡片带「草稿」标记，其余的没有', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    // 前提：数据里现在既有草稿也有稳定的组件（Button 等是草稿）；只有一边的话这条用例什么也没测。
    // 哪天草稿都转稳定了，这里会失败，到时候换一种方式造出草稿卡片
    expect(allContracts.some((c) => c.status === 'draft'), '契约数据里应该有草稿组件').toBe(true)
    expect(allContracts.some((c) => c.status !== 'draft'), '契约数据里应该有非草稿组件').toBe(true)
    const cards = new Map(overviewCards().map((a) => [a.getAttribute('href'), a]))
    for (const c of allContracts) {
      const badge = cards.get(`/components/${c.name}`)?.querySelector('.docs-badge')
      if (c.status === 'draft') expect(badge?.textContent, `${c.name} 是草稿，卡片上要有「草稿」标记`).toBe('草稿')
      else expect(badge, `${c.name} 不是草稿，卡片上不该有标记`).toBeNull()
    }
  })

  it('卡片网格随正文宽度减列：桌面宽度三列，窄屏少于三列', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    // 网格就是卡片的容器；用列轨道数（计算样式里每条轨道一个取值）数列
    const grid = overviewCards()[0]!.parentElement!
    const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length

    await page.viewport(1440, 900) // 左侧目录与本页目录都在，正文最宽（816）
    await expect.poll(columns).toBe(3)
    // 最终评审 M1：1440 宽下的横向位置照方案 §14 的 HeroUI 实测——一级标题左边缘在 288、正文宽 816（容器 1400 宽，两侧各留 20
    // 在容器之外）。曾经是 308、804：内容容器的左右内边距算进了 1400 以内
    const h1 = screen.getByRole('heading', { level: 1, name: '全部组件' }).element()
    expect({ h1Left: h1.getBoundingClientRect().left, textWidth: grid.getBoundingClientRect().width }).toEqual({ h1Left: 288, textWidth: 816 })
    await page.viewport(500, 800) // 窄屏：正文只剩三百多像素
    await expect.poll(columns).toBeLessThan(3)
    expect(grid.classList.contains('docs-overview-grid'), '网格用共用的 docs-overview-grid 类（页面总览也要用它）').toBe(true)
  })

  it('左侧目录最上面是「总览 > 全部组件」，在总览页高亮', async () => {
    const screen = await renderOverview()
    const nav = screen.getByRole('navigation', { name: '组件目录' })
    const all = nav.getByRole('link', { name: '全部组件' })
    await expect.element(all).toHaveAttribute('href', '/components')
    await expect.element(all).toHaveAttribute('aria-current', 'page')
    expect(nav.element().querySelector('.docs-sidebar-group-title')!.textContent, '「总览」是第一个分组').toBe('总览')
  })

  // NavLink 要带 end：/components 是 /components/Button 的路径前缀，不带的话「全部组件」在每个详情页上都高亮
  it('「全部组件」只在总览页本身高亮，在组件详情页上不高亮', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <App />
      </MemoryRouter>,
    )
    const nav = screen.getByRole('navigation', { name: '组件目录' })
    const all = nav.getByRole('link', { name: '全部组件' })
    await expect.element(all).toHaveAttribute('href', '/components')
    // 前提：目录确实在按当前路径高亮（详情页自己的条目是当前项），下面的「不高亮」不是空转
    expect(nav.element().querySelector('a[href="/components/Button"]')?.getAttribute('aria-current')).toBe('page')
    await expect.element(all).not.toHaveAttribute('aria-current')
  })

  it('本页目录列出四个分组，每一项都指向正文里对应的分组标题', async () => {
    const screen = await renderOverview()
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    const links = () => [...toc.element().querySelectorAll('a')]
    await expect.poll(() => links().map((a) => a.textContent), LAZY_WAIT).toEqual(['基础组件', '业务组件', '楼层', '骨架'])
    for (const a of links()) {
      const target = document.getElementById(a.getAttribute('href')!.slice(1))
      expect(target?.tagName, `${a.textContent} 的锚点`).toBe('H2')
      expect(target?.textContent).toBe(a.textContent)
    }
  })
})

// 设计负责人 2026-09-30 看过深色外壳之后的决定：深色外壳里缩略图框原来是一片片白色，现在是深色的预览舞台（docs.color.preview-stage），缩略图（组件自己的浅色截图，
// 组件只有浅色）落在上面，带 1px 边框与圆角，读起来是一块浅色的屏幕。
describe.each([
  ['light', 'rgb(255, 255, 255)'],
  ['dark', 'rgb(26, 26, 26)'],
] as const)('组件总览：%s 主题下的缩略图框', (theme, stageColor) => {
  it('缩略图框是预览舞台色；缩略图是带 1px 边框与 --radius-8 圆角的浅色画布，边框落在舞台上', async () => {
    const screen = await renderOverview()
    await expect.element(screen.getByRole('heading', { level: 1, name: '全部组件' })).toBeInTheDocument()
    await screen.getByRole('radio', { name: theme === 'dark' ? '深色' : '浅色' }).click()
    const card = document.querySelector('[data-docs-article] a.docs-overview-card[href="/components/Button"]')!
    const box = card.querySelector<HTMLElement>('.docs-overview-thumb')!
    const img = box.querySelector('img')!
    expect(getComputedStyle(box).backgroundColor, '缩略图框').toBe(stageColor)
    expect(getComputedStyle(img).backgroundColor, '缩略图的浅色画布').toBe('rgb(255, 255, 255)')
    expect(getComputedStyle(img).borderTopWidth, '缩略图的边框').toBe('1px')
    expect(getComputedStyle(img).borderTopLeftRadius, '缩略图的圆角是 --radius-8').toBe(getComputedStyle(document.documentElement).getPropertyValue('--radius-8').trim())
    expect(getComputedStyle(img).backgroundClip, '浅色画布只画到内边距为止，边框落在舞台上').toBe('padding-box')
  })
})
