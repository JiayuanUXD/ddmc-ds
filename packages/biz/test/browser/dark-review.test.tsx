// 组件暗黑模式 D4（docs/superpowers/plans/2026-10-09-dark-mode.md D4；主会话补充说明 .superpowers/sdd/dark-mode/D4-notes.md）：
// 业务组件逐张看暗色截图找出来的问题，以及重点组件对照夜间稿的计算样式断言（用例名写 Figma 夜间节点）。
// 暗黑模式用外层 <div data-theme="dark"> 显式指定（与暗色截图基准、页面根节点的写法相同）。
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { demos } from '../../src/index.js'

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
const demo = (contract: string, name: string) => {
  const d = demos[contract]?.find((x) => x.name === name)
  if (!d) throw new Error(`没有示例 ${contract}/${name}`)
  return d
}
async function renderIn(theme: 'light' | 'dark', contract: string, name: string) {
  return render(<div data-theme={theme}>{demo(contract, name).render()}</div>)
}

describe('优惠券卡片 CouponCard 会员券（Figma J8ggVhfJYKHceGctw21hOo 4755:14942 我的优惠券夜间帧）', () => {
  it('4755:14956 面额与门槛文字 #FFF4CB、4755:14981「去使用」按钮文字 #77553A（拆成两个组件值）；浅色两处都是 #955931', async () => {
    for (const [theme, amount, use] of [['dark', '#FFF4CB', '#77553A'], ['light', '#955931', '#955931']] as const) {
      const screen = await renderIn(theme, 'CouponCard', 'member-use')
      const card = screen.container.querySelector<HTMLElement>('[data-ddmc-component="CouponCard"]')!
      const amountPanel = [...card.querySelectorAll<HTMLElement>('div')].find((d) => d.style.borderRightStyle === 'dashed')!
      expect(getComputedStyle(amountPanel).color, `${theme} 面额`).toBe(rgb(amount))
      const useButton = [...card.querySelectorAll<HTMLElement>('span')].find((s) => s.textContent?.trim() === '去使用')!
      expect(getComputedStyle(useButton).color, `${theme} 去使用`).toBe(rgb(use))
      await screen.unmount()
    }
  })
})

describe('模块标题 ModuleTitle「今日疯抢」字形切图（首页夜间帧 1119:29568 的今日疯抢模块没改，按对照表 #1A1A1A → #F9F9F9）', () => {
  it('夜间：四个字形换成 #F9F9F9 的单色图层、原切图隐藏；火焰（彩色）不变；浅色仍画原切图', async () => {
    const dark = await renderIn('dark', 'ModuleTitle', 'today-frenzy')
    const tints = [...dark.container.querySelectorAll<HTMLElement>('[data-part="tinted-img"]')]
    expect(tints).toHaveLength(4)
    for (const t of tints) {
      expect(getComputedStyle(t).display).toBe('block')
      expect(getComputedStyle(t).backgroundColor).toBe(rgb('#F9F9F9'))
    }
    const shown = [...dark.container.querySelectorAll('img')].filter((i) => getComputedStyle(i).display !== 'none')
    expect(shown, '只剩火焰').toHaveLength(1)
    await dark.unmount()
    const light = await renderIn('light', 'ModuleTitle', 'today-frenzy')
    for (const t of light.container.querySelectorAll('[data-part="tinted-img"]')) expect(getComputedStyle(t).display).toBe('none')
    for (const i of light.container.querySelectorAll('img')) expect(getComputedStyle(i).display).toBe('block')
  })
})

describe('叮咚特色 DingdongFeatures：商品图在浅色卡片上用 darken 把白底融进卡片，夜间卡片变深后会把商品图整个压没', () => {
  it('夜间商品图不混合（mix-blend-mode: normal，与色板对比「商品图片蒙层」夜间 0%、商品图不压暗一致）；浅色仍是 darken', async () => {
    for (const [theme, mode] of [['dark', 'normal'], ['light', 'darken']] as const) {
      const screen = await renderIn(theme, 'DingdongFeatures', 'default')
      // 磁贴里的商品图（alt 是磁贴文案）；标题的「叮咚买菜 品质之爱」字样切图本来就不混合
      const imgs = [...screen.container.querySelectorAll('img')].filter((i) => ['有机蔬菜', '黑猪鲜肉', '深海鱼虾', '时令鲜果'].includes(i.alt))
      expect(imgs).toHaveLength(4)
      for (const img of imgs) expect(getComputedStyle(img).mixBlendMode, theme).toBe(mode)
      await screen.unmount()
    }
  })

  it('示例的衬底跟随主题（原来写死 #F5F5F5，夜间是一块浅色底）：浅色 #F5F5F5、夜间页面底 #0C0C0C', async () => {
    for (const [theme, bg] of [['dark', '#0C0C0C'], ['light', '#F5F5F5']] as const) {
      const screen = await renderIn(theme, 'DingdongFeatures', 'default')
      const backdrop = screen.container.querySelector<HTMLElement>('[data-theme] > div')!
      expect(getComputedStyle(backdrop).backgroundColor, theme).toBe(rgb(bg))
      await screen.unmount()
    }
  })
})

describe('商卡 ProductCard（Figma J8ggVhfJYKHceGctw21hOo 7256:27749「我的-收藏」夜间帧的商卡，与白天 7256:27710 成对）', () => {
  async function card() {
    const screen = await renderIn('dark', 'ProductCard', 'single-col')
    const root = screen.container.querySelector<HTMLElement>('[data-ddmc-component="ProductCard"]')!
    return { screen, root }
  }

  it('7256:27749 卡片底 #1F1F1F；7256:27757 标题 #F9F9F9；7256:27762 利益点（辅助文字）#999999', async () => {
    const { root } = await card()
    const surface = [root, ...root.querySelectorAll<HTMLElement>('*')].find((el) => getComputedStyle(el).backgroundColor !== 'rgba(0, 0, 0, 0)')!
    expect(getComputedStyle(surface).backgroundColor).toBe(rgb('#1F1F1F'))
    expect(getComputedStyle(root.querySelector('p.text-primary')!).color).toBe(rgb('#F9F9F9'))
    expect(getComputedStyle(root.querySelector('p.text-tertiary')!).color).toBe(rgb('#999999'))
  })

  it('7256:27767 价格 #FF3133、7256:27768 加购按钮品牌绿 #00B740（彩色、按钮填充色夜间不变）；商品图不压暗（色板对比「商品图片蒙层」夜间 0%）', async () => {
    const { root } = await card()
    expect(getComputedStyle(root.querySelector('.type-price-20')!).color).toBe(rgb('#FF3133'))
    expect(getComputedStyle(root.querySelector('[data-ddmc-component="CartButton"] [data-part="cart-button-fill"]')!).color).toBe(rgb('#00B740'))
    expect(root.querySelector('[data-part="image-dim"]')).toBeNull()
  })
})

describe('示例的衬底跟随主题（评审 I2：原来写死 #F5F5F5 或浅绿渐变，夜间外面一圈浅色）', () => {
  for (const [contract, name] of [['TodayFrenzy', 'default'], ['IconGrid', 'default'], ['IconGrid', 'with-indicator'], ['ProductInfoList', 'default']] as const) {
    it(`${contract}/${name}：衬底浅色 #F5F5F5、夜间页面底 #0C0C0C`, async () => {
      for (const [theme, bg] of [['dark', '#0C0C0C'], ['light', '#F5F5F5']] as const) {
        const screen = await renderIn(theme, contract, name)
        expect(getComputedStyle(screen.container.querySelector<HTMLElement>('[data-theme] > div')!).backgroundColor, theme).toBe(rgb(bg))
        await screen.unmount()
      }
    })
  }

  for (const name of ['default', 'without-ai']) {
    it(`SearchBar/${name}：衬底代表首页头部的背景（浅绿渐变），按规则「背景图叠加60%的黑色」夜间叠黑 60%、浅色这一层全透明`, async () => {
      for (const [theme, layer] of [['dark', 'rgba(0, 0, 0, 0.6)'], ['light', 'rgba(0, 0, 0, 0)']] as const) {
        const screen = await renderIn(theme, 'SearchBar', name)
        const image = getComputedStyle(screen.container.querySelector<HTMLElement>('[data-theme] > div')!).backgroundImage
        expect(image.startsWith(`linear-gradient(${layer}, ${layer}), linear-gradient(`), theme).toBe(true)
        await screen.unmount()
      }
    })
  }
})

// 设计负责人 2026-10-14 决定分割线夜间取 #515151（依据业务页走查标注 Figma J8ggVhfJYKHceGctw21hOo 5834:21145、5834:23918；商详夜间稿的走查说明 3737:6444
// 第 5 条也记了「猜你喜欢」标题的横线应是 515151）。主会话裁定这是全部分割线：原来用描边·默认画的线改用 描边·分割线（浅色同为 #E6E6E6）
describe('分割线（设计负责人 2026-10-14 决定取 #515151；原来用描边·默认画的线改用 描边·分割线）', () => {
  it('商品信息列表的虚线（标题下、行与行之间）、分割标题两侧的细线夜间 #515151，浅色仍是 #E6E6E6', async () => {
    for (const [theme, color] of [['dark', '#515151'], ['light', '#E6E6E6']] as const) {
      const list = await renderIn(theme, 'ProductInfoList', 'default')
      const dashed = [...list.container.querySelectorAll<HTMLElement>('div')].filter((d) => getComputedStyle(d).borderBottomStyle === 'dashed')
      expect(dashed.length, theme).toBeGreaterThan(1)
      for (const d of dashed) expect(getComputedStyle(d).borderBottomColor, `ProductInfoList ${theme}`).toBe(rgb(color))
      await list.unmount()
      const title = await renderIn(theme, 'DividerTitle', 'default')
      const lines = [...title.container.querySelectorAll<HTMLElement>('[data-part="线"]')]
      expect(lines.length, theme).toBe(2)
      for (const l of lines) expect(getComputedStyle(l).backgroundColor, `DividerTitle ${theme}`).toBe(rgb(color))
      await title.unmount()
    }
  })
})
