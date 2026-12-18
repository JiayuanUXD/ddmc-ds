// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4；主会话补充说明 .superpowers/sdd/dark-mode/D4-notes.md）：
// 楼层逐张看暗色截图找出来的问题（切图图标夜间看不见、浅色块、白底假设），以及重点楼层对照夜间稿的计算样式断言（用例名写 Figma 夜间节点）。
// 暗黑模式用外层 <div data-theme="dark"> 显式指定（与暗色截图基准、页面根节点的写法相同）。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { demos } from '../../src/index.js'

const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const demo = (contract: string, name = 'default') => {
  const d = demos[contract]?.find((x) => x.name === name)
  if (!d) throw new Error(`没有示例 ${contract}/${name}`)
  return d
}
async function renderIn(theme: 'light' | 'dark', contract: string, name = 'default') {
  await page.viewport(DEVICE.width, DEVICE.height)
  return render(<div data-theme={theme}>{demo(contract, name).render()}</div>)
}
const tints = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('[data-part="tinted-img"]')]

/**
 * 夜间：楼层里的单色切图都换成单色图层（颜色按 expected 计数）、原切图隐藏；浅色：原切图显示、单色图层不渲染。
 * 按单色图层的颜色计数，不按切图地址认：小的 SVG 在测试与导出里内联成 data: 地址，地址里没有文件名。
 */
async function expectTints(contract: string, expected: Record<string, number>) {
  const dark = await renderIn('dark', contract)
  const darkTints = tints(dark.container)
  const byColor: Record<string, number> = {}
  for (const t of darkTints) {
    expect(getComputedStyle(t).display).toBe('block')
    expect(t.previousElementSibling?.tagName, '单色图层紧跟在原切图后面').toBe('IMG')
    expect(getComputedStyle(t.previousElementSibling!).display, '原切图隐藏').toBe('none')
    const c = getComputedStyle(t).backgroundColor
    byColor[c] = (byColor[c] ?? 0) + 1
  }
  expect(byColor, `${contract} 夜间单色图层的颜色与个数`).toEqual(Object.fromEntries(Object.entries(expected).map(([hex, n]) => [rgb(hex), n])))
  await dark.unmount()
  const light = await renderIn('light', contract)
  const lightTints = tints(light.container)
  expect(lightTints).toHaveLength(darkTints.length)
  for (const t of lightTints) {
    expect(getComputedStyle(t).display).toBe('none')
    expect(getComputedStyle(t.previousElementSibling!).display, '浅色画原切图').toBe('block')
  }
  await light.unmount()
}
const countImgs = async (contract: string, test: (img: HTMLImageElement) => boolean) => {
  const screen = await renderIn('light', contract)
  const n = [...screen.container.querySelectorAll('img')].filter(test).length
  await screen.unmount()
  return n
}

describe('切图图标夜间看不见（颜色画在图片里）：换成颜色取设计变量的单色图层', () => {
  it('「我的」页头部（没有夜间稿，按对照表）：设置、通知 #1A1A1A → #F9F9F9，账号图标 #808080 → #999999', async () => {
    await expectTints('ProfileHeader', { '#F9F9F9': 2, '#999999': 1 })
  })

  it('骑手卡片的在线联系、拨打电话（切图 #1A1A1A，没有夜间稿，按对照表 → #F9F9F9）', async () => {
    await expectTints('OrderRiderPanel', { '#F9F9F9': 2 })
  })

  it('提单页的右箭头（切图 #808080，按对照表 → #999999）：地址模块 2 个（另有页签连接块，见下）、价格明细里每个带箭头的行', async () => {
    await expectTints('CheckoutAddressDelivery', { '#999999': 2, '#1F1F1F': 1 })
    const arrows = await countImgs('CheckoutPriceDetail', (i) => i.getAttribute('aria-hidden') === 'true')
    expect(arrows).toBeGreaterThan(0)
    await expectTints('CheckoutPriceDetail', { '#999999': arrows })
  })

  it('灵魂菜谱的难度图标（切图 #1A1A1A，按对照表 → #F9F9F9）', async () => {
    await expectTints('SoulRecipe', { '#F9F9F9': 1 })
  })

  it('商详规格的占位图标（切图 #E6E6E6，按对照表 #E6E6E6 → #2D2D2D）：示例的两个关联规格都没有图片', async () => {
    await expectTints('ProductSummary', { '#2D2D2D': 2 })
  })
})

describe('提单页地址模块的页签（Figma J8ggVhfJYKHceGctw21hOo 6105:5791 提单页夜间帧的 tab）', () => {
  it('6105:5797 中间的异形连接块夜间是卡片底 #1F1F1F（原切图是白块），6105:5792 选中页签底 #1F1F1F，6105:5791 页签条底 #0C0C0C', async () => {
    const dark = await renderIn('dark', 'CheckoutAddressDelivery')
    // 页签条里只有这一张切图
    const connector = tints(dark.container.querySelector('[data-part="tabs"]')!)[0]!
    expect(getComputedStyle(connector).backgroundColor).toBe(rgb('#1F1F1F'))
    expect(getComputedStyle(connector.previousElementSibling!).display).toBe('none')
    const tabs = dark.container.querySelector<HTMLElement>('[data-part="tabs"]')!
    expect(getComputedStyle(tabs).backgroundColor).toBe(rgb('#0C0C0C'))
    const selected = tabs.querySelector<HTMLElement>('span.bg-card')!
    expect(getComputedStyle(selected).backgroundColor).toBe(rgb('#1F1F1F'))
  })
})

describe('浅色块：推不出的组件值先取对照表或色板对比里最接近一行的夜间值（照实标推不出）', () => {
  it('「我的」页子卡底部的浅绿渐变：夜间是 #1F723C 80%（对照表 #B3E9C6 → #1F723C），不再是浅绿', async () => {
    const dark = await renderIn('dark', 'ProfileHeader')
    const sub = [...dark.container.querySelectorAll<HTMLElement>('div.rounded-card')].find((d) => d.textContent?.includes('绿卡会员日') && d.style.flex.startsWith('2'))!
    const bg = getComputedStyle(sub).backgroundImage
    expect(bg).toContain('rgba(31, 114, 60, 0.8)')
    expect(bg).not.toContain('rgba(205, 255, 207')
  })

  it('品控溯源卡片：白色 40% 提亮层夜间全透明，卡片底就是 #16301F', async () => {
    const dark = await renderIn('dark', 'QualityTraceability')
    const card = [...dark.container.querySelectorAll<HTMLElement>('*')].find((d) => getComputedStyle(d).backgroundImage.includes('rgb(22, 48, 31)'))!
    expect(card).toBeTruthy()
    expect(getComputedStyle(card).backgroundImage).not.toContain('rgba(255, 255, 255, 0.4)')
    expect(getComputedStyle(card).backgroundImage.startsWith('linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%)')).toBe(true)
  })
})

describe('品控溯源标题字（第二轮看图：卡片底改深之后，白天的近黑深绿标题字在夜间看不清）', () => {
  it('夜间标题字的渐变是品牌绿 #00B740、上面的黑色 60% 叠加层全透明（推不出，照实标）；浅色不变', async () => {
    for (const [theme, expected] of [
      ['dark', 'linear-gradient(90deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 100%), linear-gradient(90deg, rgb(0, 183, 64) 0%, rgb(0, 183, 64) 100%)'],
      ['light', 'linear-gradient(90deg, rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0.6) 100%), linear-gradient(90deg, rgb(0, 123, 64) 0%, rgb(0, 146, 76) 100%)'],
    ] as const) {
      const screen = await renderIn(theme, 'QualityTraceability')
      const title = [...screen.container.querySelectorAll<HTMLElement>('span')].find((s) => s.style.backgroundClip === 'text' || s.style.webkitBackgroundClip === 'text')!
      expect(getComputedStyle(title).backgroundImage, theme).toBe(expected)
      await screen.unmount()
    }
  })
})

describe('示例的白底、深底假设', () => {
  it('首页头部示例的深色衬底（代替真实首页的头图）两种模式都是 #1A1A1A：原来借主要文字色，夜间翻成浅色、白字看不见', async () => {
    for (const theme of ['dark', 'light'] as const) {
      const screen = await renderIn(theme, 'HomeHeader')
      expect(getComputedStyle(screen.container.querySelector<HTMLElement>('[data-theme] > div')!).backgroundColor, theme).toBe(rgb('#1A1A1A'))
      await screen.unmount()
    }
  })
})

const bgOf = (el: Element) => getComputedStyle(el).backgroundColor
const colorOf = (el: Element) => getComputedStyle(el).color
const byText = (root: ParentNode, text: string) => [...root.querySelectorAll<HTMLElement>('span, p, div')].find((e) => e.childElementCount === 0 && e.textContent?.trim() === text)!

describe('购物车商品行与结算栏（Figma J8ggVhfJYKHceGctw21hOo 505:28790 购物车夜间帧：505:29009 商品卡片、505:29010 商品行、505:29190 结算栏）', () => {
  it('505:29009 卡片底 #1F1F1F；505:29010 商品标题 #F9F9F9、规格 #999999、价格 #FF3133；选中的勾选按钮品牌绿不变', async () => {
    const screen = await renderIn('dark', 'CartItemGroup')
    const block = screen.container.querySelector<HTMLElement>('[data-ddmc-block="CartItemGroup"]')!
    expect(bgOf(block.querySelector('.bg-card')!)).toBe(rgb('#1F1F1F'))
    expect(colorOf(byText(block, '崇明生态草莓 500g 精装盒'))).toBe(rgb('#F9F9F9'))
    expect(colorOf(byText(block, '500g/盒'))).toBe(rgb('#999999'))
    expect(colorOf(byText(block, '29.9'))).toBe(rgb('#FF3133'))
    const markImg = block.querySelector<HTMLImageElement>('[role="checkbox"][aria-checked="true"] img, [aria-checked="true"] img')!
    await expect.poll(() => markImg.complete && markImg.naturalWidth > 0).toBe(true)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 24
    canvas.getContext('2d')!.drawImage(markImg, 0, 0)
    expect(`rgb(${canvas.getContext('2d')!.getImageData(6, 12, 1, 1).data.slice(0, 3).join(', ')})`).toBe(rgb('#00B740'))
  })

  it('505:29191 结算栏底 #1F1F1F；505:29194「全选」#F9F9F9；510:29814 未选中的全选按钮描边 #999999（checkbox 规则）；505:29216 去结算按钮的红色渐变不变', async () => {
    const dark = await renderIn('dark', 'CartSettleBar', 'computed')
    const block = dark.container.querySelector<HTMLElement>('[data-ddmc-block="CartSettleBar"]')!
    const surface = [block, ...block.querySelectorAll<HTMLElement>('*')].find((el) => bgOf(el) !== 'rgba(0, 0, 0, 0)')!
    expect(bgOf(surface)).toBe(rgb('#1F1F1F'))
    expect(colorOf(byText(block, '全选'))).toBe(rgb('#F9F9F9'))
    expect(getComputedStyle(block.querySelector('[aria-label="全选购物车所有商品"] span.rounded-full')!).borderTopColor).toBe(rgb('#999999'))
    const darkButton = getComputedStyle([...block.querySelectorAll<HTMLElement>('*')].find((e) => getComputedStyle(e).backgroundImage.includes('gradient'))!).backgroundImage
    await dark.unmount()
    const light = await renderIn('light', 'CartSettleBar', 'computed')
    const lightBlock = light.container.querySelector<HTMLElement>('[data-ddmc-block="CartSettleBar"]')!
    const lightButton = getComputedStyle([...lightBlock.querySelectorAll<HTMLElement>('*')].find((e) => getComputedStyle(e).backgroundImage.includes('gradient'))!).backgroundImage
    expect(darkButton).toBe(lightButton)
  })
})

describe('提单页模块（Figma J8ggVhfJYKHceGctw21hOo 6105:5779 提单页夜间帧）', () => {
  it('6105:5790 收货地址卡片底 #1F1F1F、地址文字 #F9F9F9、联系人 #999999', async () => {
    const screen = await renderIn('dark', 'CheckoutAddressDelivery')
    const block = screen.container.querySelector<HTMLElement>('[data-ddmc-block="CheckoutAddressDelivery"]')!
    expect(bgOf(block.querySelector('.bg-card')!)).toBe(rgb('#1F1F1F'))
    expect(colorOf(byText(block, '上海市浦东新区鑫智慧企业园2号楼11'))).toBe(rgb('#F9F9F9'))
    expect(colorOf(byText(block, '叮小咚  16660654099'))).toBe(rgb('#999999'))
  })

  it('6105:5870 价格明细卡片底 #1F1F1F、行标题 #F9F9F9、立减金额红色 #FF3133（彩色不变）', async () => {
    const screen = await renderIn('dark', 'CheckoutPriceDetail')
    const block = screen.container.querySelector<HTMLElement>('[data-ddmc-block="CheckoutPriceDetail"]')!
    expect(bgOf(block.querySelector('.bg-card')!)).toBe(rgb('#1F1F1F'))
    expect(colorOf(byText(block, '商品金额'))).toBe(rgb('#F9F9F9'))
    expect(colorOf(byText(block, '-¥50'))).toBe(rgb('#FF3133'))
  })

  it('6105:5789 通知条底 #1F1F1F（白天白底）、文字与图标品牌绿不变', async () => {
    const screen = await renderIn('dark', 'PageNotice')
    const block = screen.container.querySelector<HTMLElement>('[data-ddmc-block="PageNotice"]')!
    const surface = [block, ...block.querySelectorAll<HTMLElement>('*')].find((el) => bgOf(el) !== 'rgba(0, 0, 0, 0)')!
    expect(bgOf(surface)).toBe(rgb('#1F1F1F'))
    expect(colorOf(surface)).toBe(rgb('#00B740'))
    expect(colorOf(block.querySelector('span.type-standard-12')!)).toBe(rgb('#00B740'))
  })
})

describe('「我的」页会员卡（「我的」页没有夜间稿：按色板对比 Figma J8ggVhfJYKHceGctw21hOo 7768:8352「页面背景图蒙层」与优惠券夜间稿的金色按钮 4755:14980）', () => {
  it('7768:8352 会员卡底图上叠 60% 黑；4755:14980 金色按钮渐变不变、4755:14981 按钮文字 #77553A；会员状态文字 #FFE3A0 不变', async () => {
    const dark = await renderIn('dark', 'ProfileHeader')
    const block = dark.container.querySelector<HTMLElement>('[data-ddmc-block="ProfileHeader"]')!
    const cardDim = block.querySelector<HTMLElement>('[data-part="image-dim"].rounded-card')!
    expect(getComputedStyle(cardDim).display).toBe('block')
    expect(bgOf(cardDim)).toBe('rgba(0, 0, 0, 0.6)')
    const action = byText(block, '立即开通')
    expect(colorOf(action)).toBe(rgb('#77553A'))
    const darkGradient = getComputedStyle(action.closest('button')!).backgroundImage
    expect(colorOf(byText(block, '已过期3天，累计已省¥8000.09'))).toBe(rgb('#FFE3A0'))
    await dark.unmount()
    const light = await renderIn('light', 'ProfileHeader')
    const lightGradient = getComputedStyle(byText(light.container, '立即开通').closest('button')!).backgroundImage
    expect(darkGradient).toBe(lightGradient)
  })
})

// 设计负责人 2026-10-14 决定分割线夜间取 5 号色 #515151（依据业务页走查标注 Figma J8ggVhfJYKHceGctw21hOo 5834:21145「分割线统一改为5号色（即515151）」、
// 5834:23918「这5个弹窗分割线统一改为5号色（即515151）」），取代对照表规则「所有分割线在暗黑模式下都替换为6号色（即#2D2D2D）」（7256:27929）
describe('分割线（设计负责人 2026-10-14 决定取 5 号色 #515151，依据 Figma J8ggVhfJYKHceGctw21hOo 5834:21145、5834:23918 走查标注）', () => {
  it('购物车商品行之间的分割线、结算栏上边线（语义 描边·浅）、收货备注上边线、价格明细小计上边线、订单信息行的分割线夜间都是 #515151', async () => {
    const cart = await renderIn('dark', 'CartItemGroup')
    expect(getComputedStyle(cart.container.querySelector('.border-b')!).borderBottomColor).toBe(rgb('#515151'))
    await cart.unmount()
    const settle = await renderIn('dark', 'CartSettleBar')
    expect(getComputedStyle(settle.container.querySelector('.border-t')!).borderTopColor).toBe(rgb('#515151'))
    await settle.unmount()
    const insetColor = (el: Element) => /rgb\(\d+, \d+, \d+\)/.exec(getComputedStyle(el).boxShadow)?.[0]
    const address = await renderIn('dark', 'CheckoutAddressDelivery')
    const remark = [...address.container.querySelectorAll<HTMLElement>('div')].find((d) => getComputedStyle(d).boxShadow.includes('inset'))!
    expect(insetColor(remark)).toBe(rgb('#515151'))
    await address.unmount()
    const price = await renderIn('dark', 'CheckoutPriceDetail')
    expect(insetColor(price.container.querySelector('[data-part="subtotal"]')!)).toBe(rgb('#515151'))
    await price.unmount()
    const info = await renderIn('dark', 'OrderInfoRows')
    const row = [...info.container.querySelectorAll<HTMLElement>('div')].find((d) => getComputedStyle(d).boxShadow.includes('inset'))!
    expect(insetColor(row)).toBe(rgb('#515151'))
  })

  it('浅色不变：购物车商品行分割线、结算栏上边线仍是 #F5F5F5', async () => {
    const cart = await renderIn('light', 'CartItemGroup')
    expect(getComputedStyle(cart.container.querySelector('.border-b')!).borderBottomColor).toBe(rgb('#F5F5F5'))
    await cart.unmount()
    const settle = await renderIn('light', 'CartSettleBar')
    expect(getComputedStyle(settle.container.querySelector('.border-t')!).borderTopColor).toBe(rgb('#F5F5F5'))
  })
})

// 主会话裁定（2026-10-14）：「分割线」是全部分割线——原来用描边·默认画的订单商品行下边线、商详规格之间的竖线改用 描边·分割线（浅色同为 #E6E6E6，夜间 #515151）；
// 同一个楼层里的标签、胶囊外框仍用描边·默认（夜间按对照表 #2D2D2D），不跟着变
describe('描边·默认画的分割线改用 描边·分割线（主会话裁定 2026-10-14），外框描边不变', () => {
  /** 行内样式写了 0.5px 实线下边线的元素（楼层里的 hairlineBottom） */
  const hairlines = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('div, button')].filter((d) => d.style.borderBottom.includes('solid'))
  it('订单商品行的下边线夜间 #515151、浅色 #E6E6E6；同一楼层灰色说明标签的外框夜间仍是 #2D2D2D', async () => {
    for (const [theme, color] of [['dark', '#515151'], ['light', '#E6E6E6']] as const) {
      const screen = await renderIn(theme, 'OrderItem')
      const lines = hairlines(screen.container)
      expect(lines.length, theme).toBeGreaterThan(0)
      for (const l of lines) expect(getComputedStyle(l).borderBottomColor, theme).toBe(rgb(color))
      if (theme === 'dark') {
        const tag = [...screen.container.querySelectorAll<HTMLElement>('[data-ddmc-component="Tag"]')].find((t) => t.textContent === '不支持开发票')!
        expect(getComputedStyle(tag).borderTopColor, '标签外框不是分割线').toBe(rgb('#2D2D2D'))
      }
      await screen.unmount()
    }
  })

  it('商详规格之间的竖线夜间 #515151、浅色 #E6E6E6', async () => {
    for (const [theme, color] of [['dark', '#515151'], ['light', '#E6E6E6']] as const) {
      const screen = await renderIn(theme, 'ProductSummary')
      const seps = [...screen.container.querySelectorAll<HTMLElement>('span.h-28')].filter((s) => s.style.background !== '')
      expect(seps.length, theme).toBeGreaterThan(0)
      for (const s of seps) expect(getComputedStyle(s).backgroundColor, theme).toBe(rgb(color))
      await screen.unmount()
    }
  })
})

// 设计负责人 2026-10-14 决定金色标签描边以夜间稿为准取 #7B5A1F（夜间稿 4 处深金标签 6105:6064、3777:76557、3777:66965、4953:44772 与色板对比 7768:8400 gold (yyy)）
describe('促销栏的金色标签描边（设计负责人 2026-10-14 按夜间稿取 #7B5A1F，Figma J8ggVhfJYKHceGctw21hOo 3777:76557）', () => {
  it('「膨胀」标签与金色券的描边夜间都是 #7B5A1F；浅色仍是 #E3CA9E', async () => {
    for (const [theme, border] of [['dark', '#7B5A1F'], ['light', '#E3CA9E']] as const) {
      const screen = await renderIn(theme, 'PromoBar')
      const tags = [...screen.container.querySelectorAll<HTMLElement>('[data-ddmc-component="Tag"]')]
      for (const label of ['膨胀 最高至8元', '满55减4']) {
        const tag = tags.find((t) => t.textContent?.includes(label))!
        expect(getComputedStyle(tag).borderTopColor, `${theme} ${label}`).toBe(rgb(border))
      }
      await screen.unmount()
    }
  })
})

// 设计负责人 2026-10-14 决定会员文字夜间对比度不低于 4.5:1。「我的」页子卡里的会员价（5折、满69减30、¥0）原来用 会员·默认（#218F47，夜间卡片底上 3.99:1），
// 改用 价格·会员（浅色同为 #218F47，像素不变；夜间换成更浅的会员绿）。会员·默认 还给会员年限角标做字（字写在不随主题变的浅金底切图上），不改
describe('「我的」页子卡的会员价（设计负责人 2026-10-14：会员文字夜间对比度不低于 4.5:1）', () => {
  const luminance = (c: string) => {
    const [r, g, b] = c.match(/\d+/g)!.slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi! + 0.05) / (lo! + 0.05)
  }
  /** 子卡（圆角卡片）里文字正好是 text 的那个元素 */
  const subcardText = (root: ParentNode, text: string) =>
    [...root.querySelectorAll<HTMLElement>('.rounded-card span')].find((e) => e.childElementCount === 0 && e.textContent === text)!
  /** 子卡底：卡片底上叠一层自上而下的渐变（rgba 色标 + 位置），取字的 em 框下沿那一行的颜色（渐变越往下越浓，这一行最差） */
  const backdropUnder = (text: HTMLElement) => {
    const box = text.closest<HTMLElement>('.rounded-card')!
    const style = getComputedStyle(box)
    const base = style.backgroundColor.match(/\d+/g)!.slice(0, 3).map(Number)
    const stops = [...style.backgroundImage.matchAll(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\) ([\d.]+)%/g)].map((m) => ({ rgb: [1, 2, 3].map((i) => Number(m[i])), a: Number(m[4] ?? 1), at: Number(m[5]) / 100 }))
    const r = box.getBoundingClientRect()
    const t = text.getBoundingClientRect()
    const fontSize = Number.parseFloat(getComputedStyle(text).fontSize)
    const y = ((t.top + t.bottom) / 2 + fontSize / 2 - r.top) / r.height
    const [s0, s1] = stops
    const k = Math.min(1, Math.max(0, (y - s0!.at) / (s1!.at - s0!.at)))
    const a = s0!.a + (s1!.a - s0!.a) * k
    const color = s1!.rgb
    return `rgb(${base.map((v, i) => Math.round(color[i]! * a + v * (1 - a))).join(', ')})`
  }

  it('夜间：会员价的字是会员价格色（更浅的会员绿），在子卡底（卡片底叠绿色光晕，取字下沿最浓的一行）上对比度不低于 4.5:1；浅色仍是 #218F47', async () => {
    const dark = await renderIn('dark', 'ProfileHeader')
    const block = dark.container.querySelector<HTMLElement>('[data-ddmc-block="ProfileHeader"]')!
    for (const label of ['5', '折', '满', '69', '减', '30', '¥0']) {
      const el = subcardText(block, label)
      expect(colorOf(el), label).not.toBe(rgb('#218F47'))
      expect(contrast(colorOf(el), backdropUnder(el)), `${label} 在 ${backdropUnder(el)} 上`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(colorOf(el), bgOf(el.closest('.rounded-card')!)), `${label} 在卡片底上`).toBeGreaterThanOrEqual(4.5)
    }
    await dark.unmount()
    const light = await renderIn('light', 'ProfileHeader')
    for (const label of ['5', '折', '满', '69', '减', '30', '¥0']) expect(colorOf(subcardText(light.container, label)), label).toBe(rgb('#218F47'))
  })
})

describe('订单商品的灰色标签（评审 Minor 3：同一条规则「标签-填充色替换为6号色#2D2D2D」，Figma J8ggVhfJYKHceGctw21hOo 7256:27809）', () => {
  it('「不支持开发票」灰标签夜间底 #2D2D2D，与 Tag 灰色标签一致；浅色仍是 #F5F5F5', async () => {
    for (const [theme, bg] of [['dark', '#2D2D2D'], ['light', '#F5F5F5']] as const) {
      const screen = await renderIn(theme, 'OrderItem')
      const tag = [...screen.container.querySelectorAll<HTMLElement>('[data-ddmc-component="Tag"]')].find((t) => t.textContent === '不支持开发票')!
      expect(getComputedStyle(tag).backgroundColor, theme).toBe(rgb(bg))
      await screen.unmount()
    }
  })
})

