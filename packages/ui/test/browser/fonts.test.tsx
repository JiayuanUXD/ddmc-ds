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

  // 阶段 2 任务 4 需求 7（fix round 1）：以上三条断言都只看"声明了什么"（FontFaceSet 状态、
  // computedStyle 里的 font-family 字符串）——`getComputedStyle().fontFamily` 原样回显 CSS 里写的
  // 字体栈，并不能证明浏览器排版时真的选中了栈里的第一个字体来画字形；如果 DdmcSans 出于某种原因
  // 画不出来（不是网络加载失败，FontFaceSet 对这种情况完全测不出来），浏览器会静默换用栈里下一个
  // 字体渲染，但 computedStyle 仍然原样显示 "DdmcSans, ..."。截图也测不出这种差异。
  //
  // 第一版方案（用 `style={{ fontFamily: 'DdmcSans' }}` 强制单独指定这个名字，量出的宽度当作
  // "DdmcSans 的真实宽度"）有一个致命缺陷，是评审在本机实测发现的：本机 `~/Library/Fonts/` 下
  // 装着系统级的 DdmcSans-{Medium,Bold}.{otf,ttf}（大概率是早前为了在设计工具里预览这套字体、
  // 手动装进 Font Book 的，与本仓库的 @font-face 完全无关）。于是"强制只写 DdmcSans"这个名字，
  // 无论 @font-face 是否生效，都会命中这个同名的系统字体，量出同一个宽度——把 styles.css 里两条
  // @font-face 整段注释掉（模拟"字体加载失败"）后再跑，`document.fonts` 正确变空（第一条断言会
  // 失败），但按名字强制的宽度对比却"仍然通过"：真实宽度、强制 DdmcSans 的宽度、系统字体的宽度
  // 三者其实是同一个东西，根本没有真的经过 @font-face 这条链路，测试对"@font-face 失效"这个真正
  // 关心的场景是假阳性。这不是 packages/ui 的产物 bug（真实用户机器上极不可能凑巧也装着一个叫
  // DdmcSans 的字体），是这条断言本身的取证方式有洞——按名字强制指定字体，测出来的可能是"任意一个
  // 也叫这个名字的字体"，不一定是 @font-face 引用的那个文件。
  //
  // 改用「探针字体」：直接从当前文档生效的样式表里找到 DdmcSans（700/Bold）那条 @font-face 规则，
  // 取出它的 src，用 Font Loading API 把同一份字体文件重新注册成一个绝不会与任何系统字体重名的
  // 临时字族（`__DdmcSansAuditProbe__`），量出的宽度是"这份字体文件本身"的宽度，不可能被同名的
  // 系统字体污染。真实渲染的宽度应该等于探针宽度、不等于强制后备栈的宽度；如果连 @font-face 规则
  // 本身都找不到（比如两条规则被意外删掉/注释掉），第一步就直接断言失败，不会像旧版那样悄悄放过。
  function findFontFaceSrc(family: string, weight: string): string | null {
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSFontFaceRule) {
            const fam = normalizeFamily(rule.style.getPropertyValue('font-family'))
            if (fam === family && rule.style.getPropertyValue('font-weight') === weight) {
              return rule.style.getPropertyValue('src')
            }
          }
        }
      } catch {
        // 跨域样式表读不到 cssRules，忽略（本仓库的样式表都是同源，实际不会走到这里）
      }
    }
    return null
  }

  it('type-price-16 的真实渲染宽度等于「探针字体」（@font-face 引用的同一份字体文件，注册在绝不会与系统字体重名的字族名下）的宽度、不等于强制后备字体的宽度：证明确实画出了 @font-face 声明的那份字体文件，而不是静默回退', async () => {
    await renderPriceText() // 确保 DdmcSans 已经触发过加载（document.fonts.ready 见下面各次渲染）
    const digits = '0123456789' // 价格数字实际会用到的字符集
    const FALLBACK_ONLY = "'PingFang SC', sans-serif" // font.family.price 去掉 DdmcSans 后剩下的后备栈（primitive/typography.json）
    const commonStyle = { whiteSpace: 'nowrap' as const, fontSize: 16, fontWeight: 700 } // 与 text.price.16 的字号/字重一致
    const PROBE_FAMILY = '__DdmcSansAuditProbe__'

    const src = findFontFaceSrc('DdmcSans', '700')
    expect(src, 'packages/ui/src/styles.css 应该有一条 DdmcSans（font-weight: 700）的 @font-face 规则').toBeTruthy()
    const urlMatch = /url\((["']?)(.*?)\1\)/.exec(src!)
    expect(urlMatch, `@font-face 的 src 描述符解析不出 url(...)：${src}`).toBeTruthy()

    const probe = new FontFace(PROBE_FAMILY, `url(${urlMatch![2]})`)
    await probe.load()
    document.fonts.add(probe)

    try {
      const real = await render(
        <span className="type-price-16" style={{ whiteSpace: 'nowrap' }}>
          {digits}
        </span>,
      )
      await document.fonts.ready
      const realWidth = real.container.querySelector('span')!.getBoundingClientRect().width

      const probeSpan = await render(<span style={{ ...commonStyle, fontFamily: PROBE_FAMILY }}>{digits}</span>)
      await document.fonts.ready
      const probeWidth = probeSpan.container.querySelector('span')!.getBoundingClientRect().width

      const fallbackOnly = await render(<span style={{ ...commonStyle, fontFamily: FALLBACK_ONLY }}>{digits}</span>)
      await document.fonts.ready
      const fallbackOnlyWidth = fallbackOnly.container.querySelector('span')!.getBoundingClientRect().width

      // 允许极小的亚像素误差（同一浏览器、同一字体/字号/字重理论上应该完全一致，留一点容差防止
      // 无关的浮点噪声让测试偶发失败），但两种字体之间的差异必须明显大于这个容差。
      const closeEnough = (a: number, b: number): boolean => Math.abs(a - b) <= 0.1

      expect(
        closeEnough(fallbackOnlyWidth, probeWidth),
        `DdmcSans 字体文件与后备字体渲染同一段数字的宽度应该不同，测试才有意义（实测探针=${probeWidth}px，后备=${fallbackOnlyWidth}px）`,
      ).toBe(false)
      expect(
        closeEnough(realWidth, probeWidth),
        `type-price-16 的真实渲染宽度应该等于探针字体的宽度（实测真实=${realWidth}px，探针=${probeWidth}px）`,
      ).toBe(true)
      expect(
        closeEnough(realWidth, fallbackOnlyWidth),
        `type-price-16 的真实渲染宽度不应该等于强制后备字体的宽度，否则说明静默回退了（实测真实=${realWidth}px，后备=${fallbackOnlyWidth}px）`,
      ).toBe(false)
    } finally {
      document.fonts.delete(probe)
    }
  })
})
