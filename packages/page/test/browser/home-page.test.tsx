// 接手 T9 先做的 T8 遗留小项 3（task-T8-review.md Minor 3）：首页头图的接线——page.json 的 heroImage `$asset home/hero-bg.jpg`
// 经 ContentSource.assetUrl 解析成 URL，再由 PrimaryTemplate 渲染成头图层里的 <img>。楼层测试（home-header.test.tsx）用的是 data URI，
// 这里在真实首页上钉住：头图 img 存在、src 就是 hero-bg.jpg 解析出的 URL、图片真的解码出来了、计算高度 290px
// （primary-template.hero-height，290）。
import { describe, expect, it, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { realContent, renderRealPage } from './real-page.js'

describe('真实首页（content/pages/home）：头图接线', () => {
  it('头图 img 存在，src 解析自 $asset home/hero-bg.jpg，已解码，计算高度 290px', async () => {
    const screen = await renderRealPage('home')
    const expected = realContent.assetUrl('home/hero-bg.jpg')
    expect(expected).toBeTruthy()
    const template = screen.container.querySelector('[data-ddmc-template]') ?? screen.container
    const imgs = [...template.querySelectorAll('img')].filter((img) => img.getAttribute('src') === expected)
    expect(imgs).toHaveLength(1)
    const img = imgs[0] as HTMLImageElement
    await expect.poll(() => img.complete && img.naturalWidth > 0).toBe(true)
    expect(getComputedStyle(img).height).toBe('290px')
    // 头图层不接收指针、对读屏隐藏（楼层都画在它上面）
    const layer = img.parentElement as HTMLElement
    expect(layer.getAttribute('aria-hidden')).toBe('true')
    expect(getComputedStyle(layer).height).toBe('290px')
  })
})

describe('首页改版（content/pages/home-v2）：去掉品质之爱并新增频道页签', () => {
  it('不渲染 HomeFeatures，顶部展示 6 个频道页签且点击切换并跳转', async () => {
    const onNavigate = vi.fn()
    const screen = await renderRealPage('home-v2', undefined, { onNavigate })
    expect(screen.container.querySelector('[data-ddmc-block="HomeFeatures"]')).toBeNull()

    const tablist = screen.container.querySelector('[data-part="home-channel-tabs"]')
    expect(tablist).toBeTruthy()
    const tabs = [...tablist!.querySelectorAll('[role="tab"]')]
    expect(tabs.map((el) => el.textContent?.trim())).toEqual(['推荐', '新品', '超市', '品质之爱', '榜单', '今天吃啥'])
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true')

    await userEvent.click(tabs[1]!)
    expect(onNavigate).toHaveBeenCalledWith('home-new-arrivals')
    await userEvent.click(tabs[2]!)
    expect(onNavigate).toHaveBeenCalledWith('home-supermarket')
    await userEvent.click(tabs[3]!)
    expect(onNavigate).toHaveBeenCalledWith('home-quality-love')
  })

  it('三个频道页均带统一 HomeHeader 频道页签且支持切回推荐及其他频道', async () => {
    const cases = [
      { id: 'home-new-arrivals', activeIndex: 1, block: 'NewArrivalsHeader' },
      { id: 'home-supermarket', activeIndex: 2, block: 'SupermarketFeed' },
      { id: 'home-quality-love', activeIndex: 3, block: 'QualityChannelFeed' },
    ] as const
    for (const item of cases) {
      const onNavigate = vi.fn()
      const screen = await renderRealPage(item.id, undefined, { onNavigate })
      expect(screen.container.querySelector(`[data-ddmc-block="${item.block}"]`)).toBeTruthy()
      const tabs = [...screen.container.querySelectorAll('[data-part="home-channel-tabs"] [role="tab"]')]
      expect(tabs).toHaveLength(6)
      expect(tabs[item.activeIndex]?.getAttribute('aria-selected')).toBe('true')
      await userEvent.click(tabs[0]!)
      expect(onNavigate).toHaveBeenCalledWith('home-v2')
    }
  })

  it('上滑吸顶态下，频道页签与搜索栏一起保留在吸顶头部中，不含深色满减提示条', async () => {
    const screen = await renderRealPage('home-v2', 'scrolled')
    const header = screen.container.querySelector('[data-ddmc-block="HomeHeader"]')
    expect(header).toBeTruthy()
    expect(header?.textContent).toContain('可约09:30配送')
    expect(header?.textContent).toContain('母亲节鲜花')
    expect(header?.textContent).not.toContain('今日满减已就绪')
    const tablist = header?.querySelector('[data-part="home-channel-tabs"]')
    expect(tablist).toBeTruthy()
    expect(tablist!.querySelectorAll('[role="tab"]').length).toBe(6)
  })

  it('首页改版向下滚动后头部自动收起为配送时效与绿边搜索框，滚回顶部后恢复展开', async () => {
    const screen = await renderRealPage('home-v2')
    const scroller = screen.container.querySelector<HTMLElement>('[data-part="primary-scroll-content"]')
    const header = screen.container.querySelector<HTMLElement>('[data-ddmc-block="HomeHeader"]')
    expect(scroller).toBeTruthy()
    expect(header).toBeTruthy()
    expect(header!.querySelector('[data-scrolled="true"]')).toBeNull()

    scroller!.scrollTop = 200
    scroller!.dispatchEvent(new Event('scroll'))
    await expect.poll(() => Boolean(header!.querySelector('[data-scrolled="true"]'))).toBe(true)
    expect(header!.textContent).toContain('可约09:30配送')
    expect(header!.querySelectorAll('[data-part="home-channel-tabs"] [role="tab"]')).toHaveLength(6)

    scroller!.scrollTop = 0
    scroller!.dispatchEvent(new Event('scroll'))
    await expect.poll(() => header!.querySelector('[data-scrolled="true"]')).toBeNull()
    expect(header!.textContent).toContain('张建创业工坊')
  })

  it('金刚位为三行双屏：第 1 屏前两行大 icon（48px）、第三行小 icon（38px），第 2 屏 15 个全为小 icon（38px）', async () => {
    const screen = await renderRealPage('home-v2')
    const pages = [...screen.container.querySelectorAll('[data-part="icon-grid-page"]')]
    expect(pages).toHaveLength(2)

    const page1Imgs = [...pages[0]!.querySelectorAll('img')]
    expect(page1Imgs).toHaveLength(15)
    expect(getComputedStyle(page1Imgs[0]!).width).toBe('48px')
    expect(getComputedStyle(page1Imgs[9]!).width).toBe('48px')
    expect(getComputedStyle(page1Imgs[10]!).width).toBe('38px')
    expect(getComputedStyle(page1Imgs[14]!).width).toBe('38px')

    const page2Imgs = [...pages[1]!.querySelectorAll('img')]
    expect(page2Imgs).toHaveLength(15)
    for (const img of page2Imgs) {
      expect(getComputedStyle(img).width).toBe('38px')
    }
  })
})
