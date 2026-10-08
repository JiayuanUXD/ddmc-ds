// 接手 T9 先做的 T8 遗留小项 3（task-T8-review.md Minor 3）：首页头图的接线——page.json 的 heroImage `$asset home/hero-bg.png`
// 经 ContentSource.assetUrl 解析成 URL，再由 PrimaryTemplate 渲染成头图层里的 <img>。楼层测试（home-header.test.tsx）用的是 data URI，
// 这里在真实首页上钉住：头图 img 存在、src 就是 hero-bg.png 解析出的 URL、图片真的解码出来了、计算高度 290px
// （primary-template.hero-height，ddds src/dev/pages/首页.tsx:412 `height: 290`）。
import { describe, expect, it } from 'vitest'
import { realContent, renderRealPage } from './real-page.js'

describe('真实首页（content/pages/home）：头图接线', () => {
  it('头图 img 存在，src 解析自 $asset home/hero-bg.png，已解码，计算高度 290px（ddds 首页.tsx:412）', async () => {
    const screen = await renderRealPage('home')
    const expected = realContent.assetUrl('home/hero-bg.png')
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
