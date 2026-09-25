import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'

// DdmcSans 价格字体（阶段 1 任务 2）：@font-face 声明在 packages/ui/src/styles.css，
// ui 包 vitest 浏览器 project 的 setupFiles 已经引入这份样式表（见 vitest.config.ts）——
// 之前只在 primitive/typography.json 里声明了 font.family.price 这个字族名，从来没有配对应的
// @font-face，实际渲染时价格数字一直落在后备字体（PingFang SC）上。
//
// 两个坑，都是先踩过才知道要避开的：
// 1. 不能只用 `document.fonts.check('16px DdmcSans')` 当唯一断言——实测这个 API 在 "DdmcSans"
//    完全没有任何 @font-face、FontFaceSet 里一张脸都没有时也会返回 true（规范定义是"结果列表里
//    没有未加载的"，空列表天然满足，等于没测到东西）。所以先直接断言 FontFaceSet 里真的有两张
//    名为 DdmcSans、字重分别是 500/700 的脸，再补一条 check() 断言。
// 2. FontFaceSet 只在"页面上确实有内容要用这个字体"时才会真的去取字体文件——document.fonts.ready
//    等的是"当前已经触发的加载"，如果没有任何元素用到 DdmcSans，两张脸会一直停在 unloaded，不
//    代表字体没配好。所以要先渲染真实会用到 font.family.price 的文字（type-price-16 对应
//    font.weight.bold=700、type-price-12-medium 对应 font.weight.medium=500），触发浏览器
//    去加载，再等 ready、检查状态。
function normalizeFamily(family: string): string {
  return family.replace(/^['"]|['"]$/g, '')
}

async function renderPriceText() {
  await render(
    <>
      <span className="type-price-16">¥38.76</span>
      <span className="type-price-12-medium">¥8</span>
    </>,
  )
  await document.fonts.ready
}

describe('DdmcSans 价格字体加载', () => {
  it('渲染使用 type-price-* 工具类的文字后，FontFaceSet 里有两张已加载的 DdmcSans 脸（500 Medium、700 Bold）', async () => {
    await renderPriceText()
    const ddmcFaces = [...document.fonts].filter((f) => normalizeFamily(f.family) === 'DdmcSans')
    expect(ddmcFaces).toHaveLength(2)
    expect(ddmcFaces.every((f) => f.status === 'loaded'), `期望全部已加载，实际状态：${ddmcFaces.map((f) => f.status).join(', ')}`).toBe(true)
    expect(ddmcFaces.map((f) => f.weight).sort()).toEqual(['500', '700'])
  })

  it('document.fonts.check 也认为 16px/500/700 的 DdmcSans 已就绪', async () => {
    await renderPriceText()
    expect(document.fonts.check('16px DdmcSans')).toBe(true)
    expect(document.fonts.check('500 16px DdmcSans')).toBe(true)
    expect(document.fonts.check('700 16px DdmcSans')).toBe(true)
  })

  it('type-price-16 文字的计算样式确实解析到 DdmcSans（不是停在后备字体 PingFang SC 上）', async () => {
    const screen = await render(<span className="type-price-16">¥38.76</span>)
    await document.fonts.ready
    const family = getComputedStyle(screen.container.querySelector('span')!).fontFamily
    expect(normalizeFamily(family.split(',')[0]!.trim())).toBe('DdmcSans')
  })
})
