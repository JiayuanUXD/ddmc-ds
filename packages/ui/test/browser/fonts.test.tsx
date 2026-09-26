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

  // 阶段 2 任务 4 需求 7：以上三条断言都只看"声明了什么"（FontFaceSet 状态、computedStyle 里的
  // font-family 字符串）——`getComputedStyle().fontFamily` 原样回显 CSS 里写的字体栈，并不能证明
  // 浏览器排版时真的选中了栈里的第一个字体来画字形；如果 DdmcSans 出于某种原因画不出来（不是网络
  // 加载失败，FontFaceSet 对这种情况完全测不出来），浏览器会静默换用栈里下一个字体渲染，但
  // computedStyle 仍然原样显示 "DdmcSans, ..."。截图也测不出这种差异（两种字体渲染出的价格数字
  // 可能肉眼难以区分，且本仓库的截图基准不比较字体渲染细节）。
  //
  // 真正能证明"确实用 DdmcSans 画字形"的信号是版式：不同字体对同一段文字算出的宽度通常不同，
  // 于是这里比较同一段数字在「强制只用 DdmcSans」「强制只用后备栈」「type-price-16 实际引用的
  // 字体栈」三种情况下的渲染宽度——真实宽度应该等于强制 DdmcSans 的宽度，而不是等于强制后备栈
  // 的宽度；前提是这两种字体的宽度确实不同，否则宽度比较分辨不出实际用的是哪个字体，这里也一并
  // 断言，避免这条测试在两种字体恰好等宽时变成"永远通过"的假阳性。
  it('type-price-16 的真实渲染宽度等于强制 DdmcSans 的宽度、不等于强制后备字体的宽度：证明确实画出了 DdmcSans，而不是静默回退', async () => {
    await renderPriceText() // 确保 DdmcSans 已经触发过加载（document.fonts.ready 见下面各次渲染）
    const digits = '0123456789' // 价格数字实际会用到的字符集
    const FALLBACK_ONLY = "'PingFang SC', sans-serif" // font.family.price 去掉 DdmcSans 后剩下的后备栈（primitive/typography.json）
    const commonStyle = { whiteSpace: 'nowrap' as const, fontSize: 16, fontWeight: 700 } // 与 text.price.16 的字号/字重一致

    const real = await render(
      <span className="type-price-16" style={{ whiteSpace: 'nowrap' }}>
        {digits}
      </span>,
    )
    await document.fonts.ready
    const realWidth = real.container.querySelector('span')!.getBoundingClientRect().width

    const ddmcOnly = await render(<span style={{ ...commonStyle, fontFamily: 'DdmcSans' }}>{digits}</span>)
    await document.fonts.ready
    const ddmcOnlyWidth = ddmcOnly.container.querySelector('span')!.getBoundingClientRect().width

    const fallbackOnly = await render(<span style={{ ...commonStyle, fontFamily: FALLBACK_ONLY }}>{digits}</span>)
    await document.fonts.ready
    const fallbackOnlyWidth = fallbackOnly.container.querySelector('span')!.getBoundingClientRect().width

    // 允许极小的亚像素误差（同一浏览器、同一字体/字号/字重理论上应该完全一致，留一点容差防止
    // 无关的浮点噪声让测试偶发失败），但两种字体之间的差异必须明显大于这个容差。
    const closeEnough = (a: number, b: number): boolean => Math.abs(a - b) <= 0.1

    expect(
      closeEnough(fallbackOnlyWidth, ddmcOnlyWidth),
      `DdmcSans 与后备字体渲染同一段数字的宽度应该不同，测试才有意义（实测 DdmcSans=${ddmcOnlyWidth}px，后备=${fallbackOnlyWidth}px）`,
    ).toBe(false)
    expect(
      closeEnough(realWidth, ddmcOnlyWidth),
      `type-price-16 的真实渲染宽度应该等于强制 DdmcSans 的宽度（实测真实=${realWidth}px，DdmcSans=${ddmcOnlyWidth}px）`,
    ).toBe(true)
    expect(
      closeEnough(realWidth, fallbackOnlyWidth),
      `type-price-16 的真实渲染宽度不应该等于强制后备字体的宽度，否则说明静默回退了（实测真实=${realWidth}px，后备=${fallbackOnlyWidth}px）`,
    ).toBe(false)
  })
})
