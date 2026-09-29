// 组件总览（方案 §5.1）：四个分组、卡片缩略图来自第一个示例的截图基准图、本页目录列出分组。
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'

// 浏览器模式的默认视口只有 414 宽（窄屏：没有左侧目录与本页目录，本页目录要 ≥ 1280）；与 shell.test.tsx 一样先设成桌面宽度
beforeEach(async () => {
  await page.viewport(1280, 960)
})

// expect.poll 默认只等 1000ms。开发服务器上总览页要先加载全部基准图的 ?url 模块，整个文档站套件并行跑时缩略图实测
// 要 2 秒多才加载完（单独跑只要几十毫秒）；与 shell.test.tsx 的 LAZY_WAIT 一样，只放宽等待上限，断言不变。
const LAZY_WAIT = { timeout: 10_000 }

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

  it('左侧目录最上面是「总览 > 全部组件」，在总览页高亮', async () => {
    const screen = await render(
      <MemoryRouter initialEntries={['/components']}>
        <App />
      </MemoryRouter>,
    )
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
    const screen = await render(
      <MemoryRouter initialEntries={['/components']}>
        <App />
      </MemoryRouter>,
    )
    const toc = screen.getByRole('navigation', { name: '本页目录' })
    await expect.element(toc).toBeInTheDocument()
    const links = () => [...toc.element().querySelectorAll('a')]
    await expect.poll(() => links().map((a) => a.textContent)).toEqual(['基础组件', '业务组件', '楼层', '骨架'])
    for (const a of links()) {
      const target = document.getElementById(a.getAttribute('href')!.slice(1))
      expect(target?.tagName, `${a.textContent} 的锚点`).toBe('H2')
      expect(target?.textContent).toBe(a.textContent)
    }
  })
})
