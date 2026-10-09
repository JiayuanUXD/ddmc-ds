// 接手整修 A（T15b，T14 报告「五、建议修复」第 1–7 条，主会话裁定按 ddds/Figma 还原）：计算样式断言。
// 期望值一律取自 ddds 源码（~/App/ddds，只读）或 Figma 节点，用例名与注释写出处行号/节点 id，数值写死在断言里——改实现不许顺手改这里。
// 对照表：docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md §3.3、§3.9、§3.10、§4.1–§4.5、§5.13。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext } from '../../src/index.js'

// 参考机型（layout.screen，D-7：390×844）：视口一律取设计变量（tools/structure/test/device-viewport.test.ts 守着）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

const css = (el: Element) => getComputedStyle(el)
const font = (el: Element) => {
  const s = css(el)
  return [s.fontSize, s.lineHeight, s.fontWeight]
}
const size = (el: Element) => {
  const r = el.getBoundingClientRect()
  return [Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100]
}

function variantProps(block: string, variant: string): Record<string, unknown> {
  const found = contracts.find((c) => c.name === block)?.variants?.find((v) => v.name === variant)
  if (!found) throw new Error(`${block} 没有变体 ${variant}`)
  return found.props as Record<string, unknown>
}

/** 渲染楼层变体：容器 div（参考机型宽）→ data-ddmc-block 外包 → 楼层根节点 */
async function renderBlock(block: string, variant = 'default') {
  await page.viewport(DEVICE.width, DEVICE.height)
  const props = blocks[block]!.props.parse(variantProps(block, variant))
  const screen = await render(<div style={{ width: `${DEVICE.width}px` }}>{blocks[block]!.render(props, demoBlockContext(`${block}-${variant}-ddds-restore`))}</div>)
  const host = screen.container.firstElementChild as HTMLElement
  const root = host.firstElementChild!.firstElementChild as HTMLElement
  return { screen, host, root, props: props as Record<string, unknown> }
}

/** 文字节点所在的最内层元素（textContent 恰好等于 text） */
function textEl(container: Element, text: string): HTMLElement {
  const all = [...container.querySelectorAll<HTMLElement>('*')].filter((el) => el.textContent === text)
  const leaf = all.find((el) => ![...el.children].some((c) => c.textContent === text))
  if (!leaf) throw new Error(`找不到文字：${text}`)
  return leaf
}

describe('建议修复 1：HomeIconGrid 楼层背景渐变按 ddds 金刚位区/index.tsx:24（light.white → dark.black4 #F5F5F5）', () => {
  it('终点色是 #F5F5F5（ddds src/tokens/colors.ts:24 black4），不是 #FAFAFC', async () => {
    const { root } = await renderBlock('HomeIconGrid')
    const bg = css(root).backgroundImage
    expect(bg).toContain('linear-gradient')
    expect(bg).toContain('rgb(255, 255, 255)')
    expect(bg).toContain('rgb(245, 245, 245)')
    expect(bg).not.toContain('rgb(250, 250, 252)')
  })
})

describe('建议修复 2：QualityTraceability 步骤文案按 ddds 品控溯源/index.tsx:82（12/16 dark.black70）', () => {
  it('「基地直采」等步骤：字号 12、行高 16、字重 400、#4D4D4D', async () => {
    const { screen, props } = await renderBlock('QualityTraceability')
    for (const step of props.steps as string[]) {
      const el = textEl(screen.container, step)
      expect(font(el), step).toEqual(['12px', '16px', '400'])
      expect(css(el).color, step).toBe('rgb(77, 77, 77)')
    }
  })
})

describe('建议修复 3：SoulRecipe 封面艺术字按 ddds 灵魂菜谱/index.tsx:50（24 / 600 / 白）', () => {
  it('封面文字字号 24、字重 600（字族 zihunbudingti 仓库与 ddds 都没有字体文件，未还原，见 rules.md）', async () => {
    const { screen, props } = await renderBlock('SoulRecipe')
    const cover = (props.recipes as Array<{ coverText?: string }>).find((r) => r.coverText)!.coverText!
    const el = textEl(screen.container, cover)
    expect(css(el).fontSize).toBe('24px')
    expect(css(el).fontWeight).toBe('600')
    expect(css(el).color).toBe('rgb(255, 255, 255)')
  })
})

describe('建议修复 4：CategoryHeader 按 ddds dev/pages/分类页.tsx:261-361', () => {
  it('搜索区上下内边距 5、左右 9（:261 `height: 42, padding: \'5px 9px\'`）；搜索框高 32、图标与文字间距 6（:263-264）', async () => {
    const { screen } = await renderBlock('CategoryHeader')
    const search = screen.getByRole('button', { name: '请输入商品名称' }).element()
    const area = search.parentElement!
    const s = css(area)
    expect([s.paddingTop, s.paddingBottom, s.paddingLeft, s.paddingRight]).toEqual(['5px', '5px', '9px', '9px'])
    expect(area.getBoundingClientRect().height).toBeCloseTo(42, 1)
    expect(search.getBoundingClientRect().height).toBeCloseTo(32, 1)
    expect(css(search).columnGap).toBe('6px')
  })

  it('占位文字 14/16、#808080（:267）', async () => {
    const { screen } = await renderBlock('CategoryHeader')
    const el = textEl(screen.container, '请输入商品名称')
    expect(font(el)).toEqual(['14px', '16px', '400'])
    expect(css(el).color).toBe('rgb(128, 128, 128)')
  })

  it('一级分类名称 11/14/500（:323），选中白字、未选中 #1A1A1A（:325）', async () => {
    const { screen } = await renderBlock('CategoryHeader')
    const tabs = [...screen.container.querySelectorAll('[role="tab"]')]
    expect(tabs.length).toBeGreaterThan(1)
    for (const tab of tabs) {
      const label = tab.querySelector('span')!
      expect(font(label), tab.textContent ?? '').toEqual(['11px', '14px', '500'])
      expect(css(label).color).toBe(tab.getAttribute('aria-selected') === 'true' ? 'rgb(255, 255, 255)' : 'rgb(26, 26, 26)')
    }
  })

  it('「全部」两个字 12/14/500 #00B740（:348）', async () => {
    const { screen } = await renderBlock('CategoryHeader')
    for (const ch of ['全', '部']) {
      const el = textEl(screen.container, ch)
      expect(font(el), ch).toEqual(['12px', '14px', '500'])
      expect(css(el).color, ch).toBe('rgb(0, 183, 64)')
    }
  })

  it('头部下方留 9（:361 间距层 `height: 9`）', async () => {
    const { root } = await renderBlock('CategoryHeader')
    expect(css(root).paddingBottom).toBe('9px')
  })
})

describe('建议修复 5：CategoryView 按 ddds dev/pages/分类页.tsx:364-470', () => {
  it('二级分类侧栏宽 85（:368）；行高 48（:378）；选中行白底（:380）', async () => {
    const { screen } = await renderBlock('CategoryView')
    const rail = screen.getByRole('tablist', { name: '二级分类' }).element()
    expect(rail.getBoundingClientRect().width).toBeCloseTo(85, 1)
    for (const tab of rail.querySelectorAll('[role="tab"]')) {
      expect(tab.getBoundingClientRect().height, tab.textContent ?? '').toBeCloseTo(48, 1)
      if (tab.getAttribute('aria-selected') === 'true') expect(css(tab).backgroundColor).toBe('rgb(255, 255, 255)')
    }
  })

  it('选中行淡阴影 -1px 5px 14px -14px rgba(0,0,0,0.38)（:382，T16 补整修 A 评审 Minor-1）；未选中行没有阴影', async () => {
    const { screen } = await renderBlock('CategoryView')
    const rail = screen.getByRole('tablist', { name: '二级分类' }).element()
    const tabs = [...rail.querySelectorAll('[role="tab"]')]
    expect(tabs.some((tab) => tab.getAttribute('aria-selected') === 'true'), '默认变体有选中行').toBe(true)
    for (const tab of tabs) {
      const selected = tab.getAttribute('aria-selected') === 'true'
      expect(css(tab).boxShadow, tab.textContent ?? '').toBe(selected ? 'rgba(0, 0, 0, 0.38) -1px 5px 14px -14px' : 'none')
    }
  })

  it('侧栏底色 #FAFAFA（:368）按 G5 归并为 color.bg.page #F5F5F5（ΔE2000 < 2，见对照表 §4.2）', async () => {
    const { screen } = await renderBlock('CategoryView')
    const rail = screen.getByRole('tablist', { name: '二级分类' }).element()
    expect(css(rail).backgroundColor).toBe('rgb(245, 245, 245)')
  })

  it('选中行左侧绿色标条 3×24、#00B740、右侧圆角 2（:389-390），竖直居中；未选中行没有标条', async () => {
    const { screen } = await renderBlock('CategoryView')
    const rail = screen.getByRole('tablist', { name: '二级分类' }).element()
    for (const tab of rail.querySelectorAll('[role="tab"]')) {
      const bar = tab.querySelector('[data-part="active-indicator"]')
      if (tab.getAttribute('aria-selected') !== 'true') {
        expect(bar, `${tab.textContent} 未选中不该有标条`).toBeNull()
        continue
      }
      expect(bar, '选中行有标条').not.toBeNull()
      expect(size(bar!)).toEqual([3, 24])
      const s = css(bar!)
      expect(s.backgroundColor).toBe('rgb(0, 183, 64)')
      expect([s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]).toEqual(['0px', '2px', '2px', '0px'])
      const t = tab.getBoundingClientRect()
      const b = bar!.getBoundingClientRect()
      expect(b.left).toBeCloseTo(t.left, 1)
      expect(b.top + b.height / 2).toBeCloseTo(t.top + t.height / 2, 1)
    }
  })

  it('侧栏文字 12/14（:394）：选中 #00B740 / 500，未选中 #1A1A1A / 400（:396-397）', async () => {
    const { screen } = await renderBlock('CategoryView')
    const rail = screen.getByRole('tablist', { name: '二级分类' }).element()
    for (const tab of rail.querySelectorAll('[role="tab"]')) {
      const label = textEl(tab, tab.textContent ?? '')
      const selected = tab.getAttribute('aria-selected') === 'true'
      expect(font(label), tab.textContent ?? '').toEqual(['12px', '14px', selected ? '500' : '400'])
      expect(css(label).color).toBe(selected ? 'rgb(0, 183, 64)' : 'rgb(26, 26, 26)')
    }
  })

  it('三级标签栏高 40（:416）、左内边距 9、标签间距 6（:420-421）；标签高 22、左右 8、圆角 3（:431）', async () => {
    const { screen, props } = await renderBlock('CategoryView')
    const first = (props.subTags as string[])[0]!
    const tag = textEl(screen.container, first).closest('button, span[class*="rounded"]') as HTMLElement
    const row = tag.parentElement!
    expect(row.getBoundingClientRect().height).toBeCloseTo(40, 1)
    expect(css(row).paddingLeft).toBe('9px')
    expect(css(row).columnGap).toBe('6px')
    const s = css(tag)
    expect(tag.getBoundingClientRect().height).toBeCloseTo(22, 1)
    expect([s.paddingLeft, s.paddingRight]).toEqual(['8px', '8px'])
    expect(s.borderTopLeftRadius).toBe('3px')
  })

  it('排序栏高 32、左右 9（:460-461）、下分隔 0.5 #F5F5F5（:462，内侧阴影画，Chromium 1 倍屏会把 0.5 的 border 取整成 1）；排序文字 12/14 #4D4D4D（:469），排序项间距 16（:467）', async () => {
    const { screen } = await renderBlock('CategoryView')
    const sales = textEl(screen.container, '销量')
    const bar = sales.closest('[data-part="sort-bar"]') as HTMLElement
    expect(bar, '排序栏 data-part="sort-bar"').not.toBeNull()
    const s = css(bar)
    expect(bar.getBoundingClientRect().height).toBeCloseTo(32, 1)
    expect([s.paddingLeft, s.paddingRight]).toEqual(['9px', '9px'])
    expect(s.borderBottomWidth).toBe('0px')
    expect(s.boxShadow).toBe('rgb(245, 245, 245) 0px -0.5px 0px 0px inset')
    expect(font(sales)).toEqual(['12px', '14px', '400'])
    expect(css(sales).color).toBe('rgb(77, 77, 77)')
    const group = sales.closest('button')!.parentElement!
    expect(css(group).columnGap).toBe('16px')
  })
})

describe('建议修复 5（行为保持）：侧栏改为楼层自己实现后，仍是 ui Tabs 竖排的键盘模型', () => {
  it('只有选中项可 Tab 到（roving tabindex）；按 ArrowDown 焦点与选中一起移到下一项（自动激活），ArrowUp 回到上一项', async () => {
    const { screen } = await renderBlock('CategoryView')
    const rail = screen.getByRole('tablist', { name: '二级分类' }).element()
    expect(rail.getAttribute('aria-orientation')).toBe('vertical')
    const tabs = [...rail.querySelectorAll<HTMLElement>('[role="tab"]')]
    expect(tabs.map((t) => t.tabIndex)).toEqual(tabs.map((_, i) => (i === 0 ? 0 : -1)))
    tabs[0]!.focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(tabs[1])
    expect(tabs[1]!.getAttribute('aria-selected')).toBe('true')
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('false')
    await userEvent.keyboard('{ArrowUp}')
    expect(document.activeElement).toBe(tabs[0])
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true')
  })
})

describe('建议修复 6：购物车三楼层按 ddds dev/pages/购物车.tsx', () => {
  it('CartHeader：站点名按「配送至」12/14 DARK2 #4D4D4D（:389）；满减文案 12/14 DARK #1A1A1A（:406）；「去凑单」12/14 GREEN（:409）', async () => {
    const { screen, props } = await renderBlock('CartHeader')
    const site = textEl(screen.container, String(props.siteName))
    expect(font(site)).toEqual(['12px', '14px', '400'])
    expect(css(site).color).toBe('rgb(77, 77, 77)')
    const notice = textEl(screen.container, String(props.notice))
    expect(font(notice)).toEqual(['12px', '14px', '400'])
    expect(css(notice).color).toBe('rgb(26, 26, 26)')
    const more = textEl(screen.container, '去凑单')
    expect(font(more)).toEqual(['12px', '14px', '400'])
    expect(css(more).color).toBe('rgb(0, 183, 64)')
  })

  it('CartItemGroup：商品图 75×75（:175）、圆角 9、白底（:176），上叠 #F8F8F8 正片叠底（:178）；商品名 14/16/400 #1A1A1A（:183）', async () => {
    const { screen, props } = await renderBlock('CartItemGroup')
    const item = (props.items as Array<{ title: string }>)[0]!
    const image = screen.getByRole('button', { name: `查看${item.title}` }).element()
    expect(size(image)).toEqual([75, 75])
    expect(css(image).borderTopLeftRadius).toBe('9px')
    expect(css(image).backgroundColor).toBe('rgb(255, 255, 255)')
    const overlay = image.querySelector('[data-part="image-overlay"]')
    expect(overlay, '叠色层 data-part="image-overlay"').not.toBeNull()
    expect(css(overlay!).backgroundColor).toBe('rgb(248, 248, 248)')
    expect(css(overlay!).mixBlendMode).toBe('multiply')
    const title = textEl(screen.container, item.title)
    expect(font(title)).toEqual(['14px', '16px', '400'])
    expect(css(title).color).toBe('rgb(26, 26, 26)')
  })

  it('CartItemGroup：划线价 12/14 GRAY #808080、删除线（:194）', async () => {
    const { screen } = await renderBlock('CartItemGroup')
    const strike = screen.container.querySelector('s')!
    expect(strike, '有划线价').not.toBeNull()
    expect(font(strike)).toEqual(['12px', '14px', '400'])
    expect(css(strike).color).toBe('rgb(128, 128, 128)')
    expect(css(strike).textDecorationLine).toBe('line-through')
  })

  it('CartItemGroup／with-expired：失效区标题 14/16/400 DARK（:451）；「清空失效商品」14/16/400 RED #FF3133（:452）', async () => {
    const { screen } = await renderBlock('CartItemGroup', 'with-expired')
    const clear = screen.getByRole('button', { name: '清空失效商品' }).element()
    expect(font(clear)).toEqual(['14px', '16px', '400'])
    expect(css(clear).color).toBe('rgb(255, 49, 51)')
    const title = [...screen.container.querySelectorAll('span')].find((el) => el.textContent?.startsWith('失效商品'))!
    expect(font(title)).toEqual(['14px', '16px', '400'])
    expect(css(title).color).toBe('rgb(26, 26, 26)')
  })

  it('CartSettleBar：栏内边距 6/9/6/18（:511）；「全选」12/14 #1A1A1A（:514）；合计与按钮间距 6（:516）', async () => {
    const { screen, root } = await renderBlock('CartSettleBar')
    const s = css(root)
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['6px', '9px', '6px', '18px'])
    const all = textEl(screen.container, '全选')
    expect(font(all)).toEqual(['12px', '14px', '400'])
    expect(css(all).color).toBe('rgb(26, 26, 26)')
    const button = [...screen.container.querySelectorAll('button')].find((b) => b.textContent?.startsWith('去结算'))!
    expect(css(button.parentElement!).columnGap).toBe('6px')
  })

  it('CartSettleBar：结算按钮红色渐变 #ff5758→#ef3d3e 向右（:535）、宽 105、全圆角（:536）、上下 12 左右 14（:537）、文字 16/18 白（:539），高 42', async () => {
    const { screen } = await renderBlock('CartSettleBar')
    const button = [...screen.container.querySelectorAll('button')].find((b) => b.textContent?.startsWith('去结算'))!
    const s = css(button)
    expect(s.backgroundImage).toBe('linear-gradient(90deg, rgb(255, 87, 88) 0%, rgb(239, 61, 62) 100%)')
    expect(button.getBoundingClientRect().width).toBeCloseTo(105, 1)
    expect(button.getBoundingClientRect().height).toBeCloseTo(42, 1)
    expect(Number.parseFloat(s.borderTopLeftRadius)).toBeGreaterThanOrEqual(21)
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['12px', '14px', '12px', '14px'])
    const label = textEl(button, button.textContent ?? '')
    expect(font(label)).toEqual(['16px', '18px', '400'])
    expect(css(label).color).toBe('rgb(255, 255, 255)')
  })
})

describe('建议修复 7：OrderItemCorridor 商品图叠色用自己的组件值（Figma AJikPirZmrpaP59L6Gqhnn I25720:188929;4470:134375;2760:5089 fill=#F8F8F8 MULTIPLY）', () => {
  it('叠色 #F8F8F8 正片叠底，取 order-item-corridor.* 组件值，不借 stepper.*', async () => {
    const { screen, props } = await renderBlock('OrderItemCorridor')
    const item = (props.items as Array<{ title: string }>)[0]!
    const image = screen.getByRole('button', { name: `查看${item.title}` }).element()
    const overlay = image.querySelector('span[aria-hidden="true"]') as HTMLElement
    expect(css(overlay).backgroundColor).toBe('rgb(248, 248, 248)')
    expect(css(overlay).mixBlendMode).toBe('multiply')
    const style = overlay.getAttribute('style') ?? ''
    expect(style).toContain('--order-item-corridor-')
    expect(style).not.toContain('--stepper-')
  })
})
