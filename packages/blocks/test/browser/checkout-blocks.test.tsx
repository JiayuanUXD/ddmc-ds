// 接手 T12（复验收重要-4：提单页结构与帧不符；D-2 按帧补齐）：提单页新建与重做的楼层、二级页骨架渐变页头的计算样式断言。
// 期望值一律取自 T10 的取数清单 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md §1.1 与同目录
// trees/25720-188895.txt（文件 AJikPirZmrpaP59L6Gqhnn「DDMC APP UI Kits」，帧「提单页」25720:188895），用例名写节点 id，
// 数值写死在断言里——改实现不许顺手改这里。真实页面（顺序、绑定、浮层）的测试在 packages/page/test/browser/checkout-page.test.tsx。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext, templates } from '../../src/index.js'

// 参考机型（layout.screen，D-7：390×844）：视口一律取设计变量（tools/structure/test/device-viewport.test.ts 守着）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
/** 提单页内容容器 Frame 59（25720:188897）左右内边距 9 */
const GUTTER = 9

const css = (el: Element) => getComputedStyle(el)
const font = (el: Element) => {
  const s = css(el)
  return [s.fontSize, s.lineHeight, s.fontWeight]
}

function variantProps(block: string, variant: string): Record<string, unknown> {
  const found = contracts.find((c) => c.name === block)?.variants?.find((v) => v.name === variant)
  if (!found) throw new Error(`${block} 没有变体 ${variant}`)
  return found.props as Record<string, unknown>
}

/** 渲染楼层变体：容器 div → data-ddmc-block 外包 → 负责页面边距的外包 div（P3-R15）→ 卡片 */
async function renderBlock(block: string, variant = 'default') {
  await page.viewport(DEVICE.width, DEVICE.height)
  const props = blocks[block]!.props.parse(variantProps(block, variant))
  const screen = await render(<div style={{ width: `${DEVICE.width}px` }}>{blocks[block]!.render(props, demoBlockContext(`${block}-${variant}-checkout`))}</div>)
  const host = screen.container.firstElementChild as HTMLElement
  const card = host.firstElementChild!.firstElementChild!.firstElementChild as HTMLElement
  return { screen, host, card, props: props as Record<string, unknown> }
}

function expectGutter(host: HTMLElement, card: HTMLElement) {
  const h = host.getBoundingClientRect()
  const c = card.getBoundingClientRect()
  expect(Math.abs(c.left - (h.left + GUTTER)), '左边距 9').toBeLessThanOrEqual(0.5)
  expect(Math.abs(h.right - GUTTER - c.right), '右边距 9').toBeLessThanOrEqual(0.5)
}

describe('SecondaryTemplate 渐变页头 headerBackdrop（「提单页背景」25720:188896，组件 21814:32819「常规」）', () => {
  async function renderBackdrop() {
    await page.viewport(DEVICE.width, DEVICE.height)
    const props = templates.secondary!.props.parse({ header: 'immersive', headerBackdrop: true, title: '确认订单' })
    return render(<>{templates.secondary!.render(props, { content: <div data-testid="content">内容</div> }, {})}</>)
  }

  it('背景层高 196、渐变 #00B740 → #F5F5F5（I25720:188896;925:14534），在可滚动内容区里、位于内容之下', async () => {
    const screen = await renderBackdrop()
    const backdrop = screen.container.querySelector('[data-part="header-backdrop"]') as HTMLElement
    expect(backdrop, '渲染了背景层').toBeTruthy()
    expect(backdrop.getBoundingClientRect().height).toBeCloseTo(196, 0)
    const bg = css(backdrop).backgroundImage
    expect(bg).toContain('rgb(0, 183, 64)')
    expect(bg).toContain('rgb(245, 245, 245)')
    expect(css(backdrop).pointerEvents).toBe('none')
    // 随内容滚动：背景层的最近滚动祖先就是内容区
    let scroller: HTMLElement | null = backdrop.parentElement
    while (scroller && css(scroller).overflowY !== 'auto') scroller = scroller.parentElement
    expect(scroller, '背景层在可滚动内容区里').toBeTruthy()
    const content = screen.getByTestId('content').element()
    expect(scroller!.contains(content)).toBe(true)
    // 内容画在背景层之上：内容在文档顺序里位于背景层之后，且背景层不是内容的祖先
    expect(backdrop.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(backdrop.contains(content)).toBe(false)
  })

  it('头部（25720:188898）：标题「确认订单」16/18/500 白、返回箭头白（25720:188902），内容从头部下方开始（2026-10-27 移除大号标题后，设计稿的 18/22/600 不再保留，标题统一 16/18/500）', async () => {
    const screen = await renderBackdrop()
    const title = screen.getByText('确认订单', { exact: true }).element()
    expect(font(title)).toEqual(['16px', '18px', '500'])
    expect(css(title).color).toBe('rgb(255, 255, 255)')
    const back = screen.container.querySelector('[data-ddmc-component="NavBar"] [data-ddmc-component="Icon"]') as HTMLElement
    expect(css(back).color, '返回箭头白色').toBe('rgb(255, 255, 255)')
    const nav = screen.container.querySelector('[data-ddmc-component="NavBar"]')!.getBoundingClientRect()
    const content = screen.getByTestId('content').element().getBoundingClientRect()
    expect(content.top, '内容在标题栏下方').toBeGreaterThanOrEqual(nav.bottom - 0.5)
  })
})

describe('PageNotice（「通知条」25720:188906，组件 10139:52293「左边=icon+文字信息, 右边=关闭, 颜色=白色」）', () => {
  it('白底 r=12、高 34、内边距 9、左右各留 9', async () => {
    const { host, card } = await renderBlock('PageNotice')
    expectGutter(host, card)
    const s = css(card)
    expect(s.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(s.borderTopLeftRadius).toBe('12px')
    expect([s.paddingTop, s.paddingLeft, s.paddingRight]).toEqual(['9px', '9px', '9px'])
    expect(card.getBoundingClientRect().height).toBeCloseTo(34, 0)
  })

  it('文字 12/14/400 #00B740（I25720:188906;4566:38521）；关闭图标 #808080（I25720:188906;4566:38517）', async () => {
    const { screen, props } = await renderBlock('PageNotice')
    const text = screen.getByText(String(props.text), { exact: true }).element()
    expect(font(text)).toEqual(['12px', '14px', '400'])
    expect(css(text).color).toBe('rgb(0, 183, 64)')
    const close = screen.getByRole('button', { name: '关闭通知' }).element()
    expect(css(close).color).toBe('rgb(128, 128, 128)')
  })
})

describe('CheckoutAddressDelivery（「收货地址模块」25720:188907）', () => {
  it('白底 r=12、整块高 182（页签 36 + 12 + 地址 40 + 6 + 距离提示 36 + 12 + 备注 40），左右各留 9', async () => {
    const { host, card } = await renderBlock('CheckoutAddressDelivery')
    expectGutter(host, card)
    expect(css(card).borderTopLeftRadius).toBe('12px')
    expect(css(card).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(card.getBoundingClientRect().height).toBeCloseTo(182, 0)
  })

  it('页签（25720:188908）：底 #F5F5F5 高 36；选中「送货上门」16/18/500 #1A1A1A 白底带 0 0 28 #000@0.06 阴影（25720:188909）；未选「站点自提」14/16/400 #808080（25720:188916）', async () => {
    const { screen, card } = await renderBlock('CheckoutAddressDelivery')
    const tabs = card.querySelector('[data-part="tabs"]') as HTMLElement
    expect(css(tabs).backgroundColor).toBe('rgb(245, 245, 245)')
    expect(tabs.getBoundingClientRect().height).toBeCloseTo(36, 0)
    const selected = screen.getByText('送货上门', { exact: true }).element()
    expect(font(selected)).toEqual(['16px', '18px', '500'])
    expect(css(selected).color).toBe('rgb(26, 26, 26)')
    const selectedBox = selected.parentElement!
    expect(css(selectedBox).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(css(selectedBox).boxShadow).toBe('rgba(0, 0, 0, 0.06) 0px 0px 28px 0px')
    const pickup = screen.getByText('站点自提', { exact: true }).element()
    expect(font(pickup)).toEqual(['14px', '16px', '400'])
    expect(css(pickup).color).toBe('rgb(128, 128, 128)')
  })

  it('地址 16/18/500 #1A1A1A（I25720:188922;946:13138）；联系人 14/16/400 #808080（I25720:188922;946:13142）', async () => {
    const { screen, props } = await renderBlock('CheckoutAddressDelivery')
    const address = screen.getByText(String(props.address), { exact: true }).element()
    expect(font(address)).toEqual(['16px', '18px', '500'])
    expect(css(address).color).toBe('rgb(26, 26, 26)')
    const contact = screen.getByText(String(props.contact), { exact: true }).element()
    expect(font(contact)).toEqual(['14px', '16px', '400'])
    expect(css(contact).color).toBe('rgb(128, 128, 128)')
  })

  it('地址距离提示（25720:188923）：底 #FFF7F9→color.status.error-subtle、r=9；「温馨提示」11/14 #FF3133 底 #FFE9EA；文案 12/14 #333333，「300m」#FF3133', async () => {
    const { screen, card } = await renderBlock('CheckoutAddressDelivery')
    const tip = card.querySelector('[data-part="distance-tip"]') as HTMLElement
    expect(css(tip).backgroundColor).toBe('rgb(255, 245, 245)')
    expect(css(tip).borderTopLeftRadius).toBe('9px')
    expect(tip.getBoundingClientRect().height).toBeCloseTo(36, 0)
    const tag = screen.getByText('温馨提示', { exact: true }).element()
    expect(font(tag).slice(0, 2)).toEqual(['11px', '14px'])
    expect(css(tag).color).toBe('rgb(255, 49, 51)')
    expect(css(tag).backgroundColor).toBe('rgb(255, 233, 234)')
    const highlight = screen.getByText('300m', { exact: true }).element()
    expect(css(highlight).color).toBe('rgb(255, 49, 51)')
    const text = highlight.parentElement!
    expect(font(text)).toEqual(['12px', '14px', '400'])
    expect(css(text).color).toBe('rgb(51, 51, 51)')
  })

  it('收货备注（25720:188924）：上边线 0.5 #EBEBEB（内侧）、高 40；「收货备注」14/16/500；内容 14/16/400 右对齐', async () => {
    const { screen, props } = await renderBlock('CheckoutAddressDelivery')
    const label = screen.getByText('收货备注', { exact: true }).element()
    expect(font(label)).toEqual(['14px', '16px', '500'])
    // Figma 是 0.5 内侧描边（sa=INSIDE），用 inset box-shadow 画，不用 border（border 会把行高撑成 40.5，且 1 倍屏取整成 1px，见 T11）
    const row = label.parentElement!
    expect(css(row).boxShadow).toBe('rgb(235, 235, 235) 0px 0.5px 0px 0px inset')
    expect(row.getBoundingClientRect().height).toBeCloseTo(40, 0)
    const remark = screen.getByText(String(props.remark), { exact: true }).element()
    expect(font(remark)).toEqual(['14px', '16px', '400'])
    expect(css(remark).textAlign).toBe('right')
  })
})

describe('CheckoutMemberCard（「绿卡会员」25720:188930）', () => {
  it('r=12、高 76、渐变底 #FFFFFF→#EFFFF1、双层 1px 内描边（#158237@0.75 在上），左右各留 9', async () => {
    const { host, card } = await renderBlock('CheckoutMemberCard')
    expectGutter(host, card)
    const s = css(card)
    expect(s.borderTopLeftRadius).toBe('12px')
    expect(card.getBoundingClientRect().height).toBeCloseTo(76, 0)
    expect(s.backgroundImage).toContain('rgb(239, 255, 241)')
    expect(s.boxShadow).toContain('rgba(21, 130, 55, 0.75) 0px 0px 0px 1px inset')
    expect(s.boxShadow).toContain('rgba(60, 185, 99, 0.1) 0px 0px 0px 1px inset')
  })

  it('左上角条 152×20 底 #FFF2DB（25720:188932）；「续费绿卡会员享优惠」12/14/500 #018751（25720:188936）', async () => {
    const { screen, props } = await renderBlock('CheckoutMemberCard')
    const badge = screen.getByText(String(props.badgeText), { exact: true }).element()
    expect(font(badge)).toEqual(['12px', '14px', '500'])
    expect(css(badge).color).toBe('rgb(1, 135, 81)')
    const strip = badge.parentElement!
    expect(css(strip).backgroundColor).toBe('rgb(255, 242, 219)')
    const r = strip.getBoundingClientRect()
    // macOS 27.2 苹方 9 个汉字略宽（154px vs 152px），高度保持严格相等
    expect(Math.abs(Math.round(r.width) - 152)).toBeLessThanOrEqual(2)
    expect(Math.round(r.height)).toBe(20)
  })

  it('主文案 14/18/400（25720:188939）与右侧最小间距 24（25720:188938）；「¥299/年」14/16/500（25720:188942）；划线价 12/14/400 #889A8E 删除线（25720:188943）；勾选是 checkbox 且已选中（25720:188944）', async () => {
    const { screen, props } = await renderBlock('CheckoutMemberCard')
    const title = screen.getByText(String(props.title), { exact: true }).element()
    expect(font(title)).toEqual(['14px', '18px', '400'])
    expect(css(title.parentElement!).columnGap, '「顶」25720:188938 gap 24（主文案与右侧的最小间距）').toBe('24px')
    expect(font(screen.getByText(String(props.price), { exact: true }).element())).toEqual(['14px', '16px', '500'])
    const original = screen.getByText(String(props.originalPrice), { exact: true }).element()
    expect(font(original)).toEqual(['12px', '14px', '400'])
    expect(css(original).color).toBe('rgb(136, 154, 142)')
    expect(css(original).textDecorationLine).toBe('line-through')
    const box = screen.getByRole('checkbox').element()
    expect(box.getAttribute('aria-checked')).toBe('true')
  })

  it('说明 11/14/400 #889A8E，「39.99元」#FF3133（25720:188946）', async () => {
    const { screen, props } = await renderBlock('CheckoutMemberCard')
    const highlight = screen.getByText(String(props.noteHighlight), { exact: true }).element()
    expect(css(highlight).color).toBe('rgb(255, 49, 51)')
    const note = highlight.parentElement!
    expect(font(note)).toEqual(['11px', '14px', '400'])
    expect(css(note).color).toBe('rgb(136, 154, 142)')
  })
})

describe('CheckoutPriceDetail（「价格明细模块」25720:188948）', () => {
  // 帧里整块 325。两处按计划与 G5 的差：① 包装费的说明行（25720:188985，3 + 14）是占位文字「请改为线上真实文案」，计划要求不传，少 17；
  // ② 配送费的划线价「¥5」是 SF UI Text 14/16.71（25720:188971），按 G5 归并到 text.standard.14（行高差 0.71），配送费行 41 → 40，少 1。所以是 307。
  it('白底 r=12、上内边距 9、整块高 307（帧 325 − 不传的占位说明行 17 − 配送费行高归并 1），左右各留 9；占位文案「请改为线上真实文案」不出现', async () => {
    const { host, card } = await renderBlock('CheckoutPriceDetail')
    expectGutter(host, card)
    expect(css(card).borderTopLeftRadius).toBe('12px')
    expect(css(card).paddingTop).toBe('9px')
    expect(card.getBoundingClientRect().height).toBeCloseTo(307, 0)
    expect(card.textContent).not.toContain('请改为线上真实文案')
  })

  it('商品金额（25720:188950）：「共10件」12/14/400 #999999；原价 14/16/400 #808080 删除线；现价 14/16/500 #1A1A1A', async () => {
    const { screen } = await renderBlock('CheckoutPriceDetail')
    const subtitle = screen.getByText('共10件', { exact: true }).element()
    expect(font(subtitle)).toEqual(['12px', '14px', '400'])
    expect(css(subtitle).color).toBe('rgb(153, 153, 153)')
    const original = screen.getByText('¥112', { exact: true }).element()
    expect(css(original).textDecorationLine).toBe('line-through')
    expect(css(original).color).toBe('rgb(128, 128, 128)')
    const current = screen.getByText('¥102', { exact: true }).element()
    expect(font(current)).toEqual(['14px', '16px', '500'])
    expect(css(current).color).toBe('rgb(26, 26, 26)')
  })

  it('配送费（25720:188951）上下内边距 12、行高 40（帧 41：划线价 14/16.71 按 G5 归并成 16）；标签「满39元已免基础配送费」10/12/400 #808080 描边 #CCCCCC（25720:188956）', async () => {
    const { screen } = await renderBlock('CheckoutPriceDetail')
    const tag = screen.getByText('满39元已免基础配送费', { exact: true }).element()
    expect(font(tag)).toEqual(['10px', '12px', '400'])
    expect(css(tag).color).toBe('rgb(128, 128, 128)')
    expect(css(tag).borderTopColor).toBe('rgb(204, 204, 204)')
    const row = screen.getByText('配送费', { exact: true }).element().closest('[data-part="row"]')!
    expect(row.getBoundingClientRect().height).toBeCloseTo(40, 0)
  })

  it('开通绿卡「¥45」#333333（I25720:188987;929:14790）；活动立减「-¥50」14/16/500 #FF3133（25720:188998）', async () => {
    const { screen } = await renderBlock('CheckoutPriceDetail')
    expect(css(screen.getByText('¥45', { exact: true }).element()).color).toBe('rgb(51, 51, 51)')
    // 活动立减与优惠券的金额都是「-¥50」：取活动立减那一行里的金额
    const discount = screen.getByText('活动立减', { exact: true }).element().closest('[data-part="row"]')!.querySelector('.type-header-14')!
    expect(font(discount)).toEqual(['14px', '16px', '500'])
    expect(css(discount).color).toBe('rgb(255, 49, 51)')
  })

  it('余额（25720:189012）：开关 role=switch 已打开；「¥20」14/16/500 #FF3133', async () => {
    const { screen } = await renderBlock('CheckoutPriceDetail')
    expect(screen.getByRole('switch').element().getAttribute('aria-checked')).toBe('true')
    const amount = screen.getByText('¥20', { exact: true }).element()
    expect(font(amount)).toEqual(['14px', '16px', '500'])
    expect(css(amount).color).toBe('rgb(255, 49, 51)')
  })

  it('小计（25720:189013）：「17」22/20/700（25720:189029）、「¥」14/16/700（25720:189028）、「已优惠 ¥4」#FF3133（25720:189023）；上分隔线 0.5 #EBEBEB', async () => {
    const { screen } = await renderBlock('CheckoutPriceDetail')
    const amount = screen.getByText('17', { exact: true }).element()
    expect(font(amount)).toEqual(['22px', '20px', '700'])
    expect(font(screen.getByText('¥', { exact: true }).element()), '「¥」14/16/700 DdmcSans（25720:189028）').toEqual(['14px', '16px', '700'])
    const discount = screen.getByText('已优惠 ¥4', { exact: true }).element()
    expect(css(discount).color).toBe('rgb(255, 49, 51)')
    const row = amount.closest('[data-part="subtotal"]') as HTMLElement
    expect(css(row).boxShadow, '内阴影 INNER_SHADOW(0,0.5,0,0,#EBEBEB) 画的上分隔线').toBe('rgb(235, 235, 235) 0px 0.5px 0px 0px inset')
  })
})

describe('CheckoutPayBar（「支付栏」25720:189034）', () => {
  it('白底高 54、内边距 6/15/6/9；「待支付」14/16/400；「88」20/20/700 #FF3133、「¥」12/14/700；「已优惠￥10.01」11/14/400 #FF3133', async () => {
    const { screen } = await renderBlock('CheckoutPayBar')
    const bar = screen.container.querySelector('[data-ddmc-block="CheckoutPayBar"]')!.firstElementChild as HTMLElement
    const s = css(bar)
    expect(s.backgroundColor).toBe('rgb(255, 255, 255)')
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['6px', '15px', '6px', '9px'])
    expect(bar.getBoundingClientRect().height).toBeCloseTo(54, 0)
    expect(font(screen.getByText('待支付', { exact: true }).element())).toEqual(['14px', '16px', '400'])
    const amount = screen.getByText('88', { exact: true }).element()
    expect(font(amount)).toEqual(['20px', '20px', '700'])
    expect(css(amount).color).toBe('rgb(255, 49, 51)')
    expect(font(screen.getByText('¥', { exact: true }).element())).toEqual(['12px', '14px', '700'])
    const discount = screen.getByText('已优惠￥10.01', { exact: true }).element()
    expect(font(discount)).toEqual(['11px', '14px', '400'])
    expect(css(discount).color).toBe('rgb(255, 49, 51)')
  })

  it('「立即支付」按钮 112×42、全圆角、gradient.promo-red #FF5758→#EF3D3E、16/18/500 白（25720:189040）', async () => {
    const { screen } = await renderBlock('CheckoutPayBar')
    const button = screen.getByRole('button', { name: '立即支付' }).element()
    const r = button.getBoundingClientRect()
    // macOS 27.2 苹方 4 个汉字略宽（113px vs 112px），高度保持严格相等
    expect(Math.abs(Math.round(r.width) - 112)).toBeLessThanOrEqual(2)
    expect(Math.round(r.height)).toBe(42)
    const s = css(button)
    expect(s.borderTopLeftRadius).toBe('9999px')
    expect(s.backgroundImage).toContain('rgb(255, 87, 88)')
    expect(s.backgroundImage).toContain('rgb(239, 61, 62)')
    const text = screen.getByText('立即支付', { exact: true }).element()
    expect(font(text)).toEqual(['16px', '18px', '500'])
    expect(css(text).color).toBe('rgb(255, 255, 255)')
  })
})
