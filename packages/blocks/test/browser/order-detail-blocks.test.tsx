// 接手 T13（复验收重要-4：订单详情结构与帧不符；D-2 按帧补齐）：订单详情页新建的五个楼层的计算样式断言。
// 期望值一律取自 T10 的取数清单 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md §1.2、§2.4 与同目录
// trees/25708-175995.txt、trees/10204-53878.txt（文件 AJikPirZmrpaP59L6Gqhnn「DDMC APP UI Kits」，帧「订单详情_配送中」25708:175995），
// 用例名写节点 id，数值写死在断言里——改实现不许顺手改这里。真实页面（顺序、状态、绑定、浮层）的测试在
// packages/page/test/browser/order-detail-page.test.tsx。
import { values } from '@ddmc-ds/tokens'
import { Icon } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext } from '../../src/index.js'

// 参考机型（layout.screen，D-7：390×844）：视口一律取设计变量（tools/structure/test/device-viewport.test.ts 守着）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
/** 订单详情内容容器「信息」（25708:175996）左右内边距 9 */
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

/** 渲染楼层变体（可覆盖 props）：容器 div → data-ddmc-block 外包 → 负责页面边距的外包 div（P3-R15）→ 卡片 */
async function renderBlock(block: string, variant = 'default', override: Record<string, unknown> = {}) {
  await page.viewport(DEVICE.width, DEVICE.height)
  const props = blocks[block]!.props.parse({ ...variantProps(block, variant), ...override })
  const screen = await render(<div style={{ width: `${DEVICE.width}px` }}>{blocks[block]!.render(props, demoBlockContext(`${block}-${variant}-order-detail`))}</div>)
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

describe('OrderStatusHeader（「订单详情/状态栏」25708:175997）', () => {
  it('高 24、左内边距 6、左右各留 9；「配送中」20/24/500 #1A1A1A（25708:175998）', async () => {
    const { screen, host, card } = await renderBlock('OrderStatusHeader')
    expectGutter(host, card)
    expect(card.getBoundingClientRect().height).toBeCloseTo(24, 0)
    expect(css(card).paddingLeft).toBe('6px')
    const status = screen.getByText('配送中', { exact: true }).element()
    expect(font(status)).toEqual(['20px', '24px', '500'])
    expect(css(status).color).toBe('rgb(26, 26, 26)')
  })

  it('「详细信息」14/16/400 #1A1A1A（25708:176000）+ 向右箭头 16（25708:176001，组件 12431:52144 旋转 180°），间距 3（25708:175999 gap 3）', async () => {
    const { screen } = await renderBlock('OrderStatusHeader')
    const detail = screen.getByText('详细信息', { exact: true }).element()
    expect(font(detail)).toEqual(['14px', '16px', '400'])
    expect(css(detail).color).toBe('rgb(26, 26, 26)')
    const button = screen.getByRole('button', { name: /详细信息/ }).element()
    const icon = button.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    const reference = await render(<Icon name="Right 2" size={16} />)
    expect(icon.innerHTML, '与 ui Icon「Right 2」16 同一个图形').toBe(reference.container.querySelector('[data-ddmc-component="Icon"]')!.innerHTML)
    expect(icon.getBoundingClientRect().left - detail.getBoundingClientRect().right).toBeCloseTo(3, 0)
  })
})

describe('PageNotice 变体 white-neutral-close-first（「通知条」25708:176002，组件 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」）', () => {
  it('白底 r=12、高 36、内边距 6/9、左右各留 9（25708:176002 pad 6/9/6/9）', async () => {
    const { host, card } = await renderBlock('PageNotice', 'white-neutral-close-first')
    expectGutter(host, card)
    const s = css(card)
    expect(s.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(s.borderTopLeftRadius).toBe('12px')
    expect([s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft]).toEqual(['6px', '9px', '6px', '9px'])
    expect(card.getBoundingClientRect().height).toBeCloseTo(36, 0)
  })

  it('关闭图标在左、描边 #999999（I25708:176002;4566:38500;1041:23656），文字 14/16/400 #333333（I25708:176002;4566:38493），间距 3（4566:38506 gap 3）', async () => {
    const { screen, props } = await renderBlock('PageNotice', 'white-neutral-close-first')
    const close = screen.getByRole('button', { name: '关闭通知' }).element()
    const text = screen.getByText(String(props.text), { exact: true }).element()
    expect(close.getBoundingClientRect().right, '关闭在文字左边').toBeLessThanOrEqual(text.getBoundingClientRect().left)
    expect(css(close).color).toBe('rgb(153, 153, 153)')
    expect(font(text)).toEqual(['14px', '16px', '400'])
    expect(css(text).color).toBe('rgb(51, 51, 51)')
    expect(text.getBoundingClientRect().left - close.getBoundingClientRect().right).toBeCloseTo(3, 0)
  })

  it('按钮「去开启」高 24、r=100、渐变 #24D64E→#2DBA59（gradient.brand）、左右内边距 9、文字 12/14/400 白（I25708:176002;4566:38494;3175:13729/13732）', async () => {
    const { screen } = await renderBlock('PageNotice', 'white-neutral-close-first')
    const button = screen.getByRole('button', { name: '去开启' }).element()
    const pill = button.firstElementChild as HTMLElement
    const s = css(pill)
    expect(pill.getBoundingClientRect().height).toBeCloseTo(24, 0)
    expect(s.backgroundImage).toContain('rgb(36, 214, 78)')
    expect(s.backgroundImage).toContain('rgb(45, 186, 89)')
    expect([s.paddingLeft, s.paddingRight]).toEqual(['9px', '9px'])
    expect(Number.parseFloat(s.borderTopLeftRadius)).toBeGreaterThanOrEqual(12)
    expect(font(pill)).toEqual(['12px', '14px', '400'])
    expect(s.color).toBe('rgb(255, 255, 255)')
  })
})

describe('OrderRiderPanel（「小哥面板」25708:176004，组件 10204:53878）', () => {
  it('r=12 裁切、高 59（内容 I25708:176004;10204:53722：pad 9/15、白底）、左右各留 9；帧里隐藏的防疫头部与检测标签默认不渲染', async () => {
    const { screen, host, card } = await renderBlock('OrderRiderPanel')
    expectGutter(host, card)
    expect(css(card).borderTopLeftRadius).toBe('12px')
    expect(css(card).overflow).toBe('hidden')
    expect(card.getBoundingClientRect().height).toBeCloseTo(59, 0)
    const body = card.lastElementChild as HTMLElement
    expect(css(body).backgroundColor).toBe('rgb(255, 255, 255)')
    expect([css(body).paddingTop, css(body).paddingLeft]).toEqual(['9px', '15px'])
    expect(screen.container.textContent).not.toContain('防疫')
  })

  it('头像 40×40（I25708:176004;10204:53724）、与名字间距 9；「丁小咚」14/16/400 #1A1A1A（10204:53725）', async () => {
    const { screen } = await renderBlock('OrderRiderPanel')
    const name = screen.getByText('丁小咚', { exact: true }).element()
    expect(font(name)).toEqual(['14px', '16px', '400'])
    expect(css(name).color).toBe('rgb(26, 26, 26)')
    const avatar = screen.container.querySelector('img[alt="骑手头像"]') as HTMLElement
    const r = avatar.getBoundingClientRect()
    expect([Math.round(r.width), Math.round(r.height)]).toEqual([40, 40])
    expect(name.getBoundingClientRect().left - r.right).toBeCloseTo(9, 0)
  })

  it('联系入口 44 宽、图标 24 + 文字 11/14/400 #1A1A1A，间距 3（10204:53728 gap 3），两列间距 18（10204:53726 gap 18）；在线联系带数字角标「2」（ui Badge）', async () => {
    const { screen } = await renderBlock('OrderRiderPanel')
    const chat = screen.getByRole('button', { name: /在线联系/ }).element()
    const call = screen.getByRole('button', { name: /拨打电话/ }).element()
    expect(chat.getBoundingClientRect().width).toBeCloseTo(44, 0)
    expect(call.getBoundingClientRect().left - chat.getBoundingClientRect().right).toBeCloseTo(18, 0)
    const label = screen.getByText('在线联系', { exact: true }).element()
    expect(font(label)).toEqual(['11px', '14px', '400'])
    expect(css(label).color).toBe('rgb(26, 26, 26)')
    const icon = chat.querySelector('img') as HTMLElement
    expect(Math.round(icon.getBoundingClientRect().width)).toBe(24)
    expect(label.getBoundingClientRect().top - icon.getBoundingClientRect().bottom).toBeCloseTo(3, 0)
    const badge = chat.querySelector('[data-ddmc-component="Badge"]') as HTMLElement
    expect(badge.textContent).toBe('2')
  })

  it('传入防疫头部与检测标签（Q9 取 B：结构保留为可选参数）：头部底 #F2FFF4（10204:53704）、文字 #7DAD85（10204:53721）、分隔 #B3E0B6（10204:53720）；标签底 #F2FFF4 r=3、文字 #2FB157（10204:53739）', async () => {
    const { screen, card } = await renderBlock('OrderRiderPanel', 'default', { safetyNote: '骑手每日进行防疫检测', checkTags: ['体温正常'] })
    const header = card.firstElementChild as HTMLElement
    expect(css(header).backgroundColor).toBe('rgb(242, 255, 244)')
    const note = screen.getByText('骑手每日进行防疫检测', { exact: true }).element()
    expect(css(note).color).toBe('rgb(125, 173, 133)')
    expect(header.querySelector('[data-part="safety-divider"]') && css(header.querySelector('[data-part="safety-divider"]')!).backgroundColor).toBe('rgb(179, 224, 182)')
    const tag = screen.getByText('体温正常', { exact: true }).element()
    expect(css(tag).color).toBe('rgb(47, 177, 87)')
    const tagBox = tag.parentElement as HTMLElement
    expect(css(tagBox).backgroundColor).toBe('rgb(242, 255, 244)')
    expect(css(tagBox).borderTopLeftRadius).toBe('3px')
  })
})

describe('OrderInfoRows（「预约时间/收货地址」25708:176005，「列表」组件 10204:54355）', () => {
  it('白底 r=12、左右各留 9；两行高 46 / 62（pad 15，地址两行）', async () => {
    const { host, card } = await renderBlock('OrderInfoRows')
    expectGutter(host, card)
    expect(css(card).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(css(card).borderTopLeftRadius).toBe('12px')
    const rows = [...card.children] as HTMLElement[]
    expect(rows.map((r) => Math.round(r.getBoundingClientRect().height))).toEqual([46, 62])
    expect(css(rows[0]!).paddingLeft).toBe('15px')
  })

  it('标题 14/16/400 #808080（I25708:176006;3981:58506）；内容 14/16/400 #333333 右对齐（I25708:176006;3981:58511）；第一行下边线 0.5 #EEEEEE（25708:176006 sw=0/0/0.5/0）', async () => {
    const { screen, card } = await renderBlock('OrderInfoRows')
    const label = screen.getByText('预约时间', { exact: true }).element()
    expect(font(label)).toEqual(['14px', '16px', '400'])
    expect(css(label).color).toBe('rgb(128, 128, 128)')
    const value = card.firstElementChild!.lastElementChild as HTMLElement
    expect(font(value)).toEqual(['14px', '16px', '400'])
    expect(css(value).color).toBe('rgb(51, 51, 51)')
    expect(css(value).textAlign).toBe('right')
    expect(css(card.firstElementChild!).boxShadow).toContain('rgb(238, 238, 238)')
    expect(css(card.lastElementChild!).boxShadow).toBe('none')
  })
})

describe('OrderRewardEntry（「鱼塘」25708:176008）', () => {
  it('白底 r=12、高 45、内边距 9/15、左右各留 9；图标 27×27（25708:176010）与标题间距 6（25708:176009 gap 6）', async () => {
    const { screen, host, card } = await renderBlock('OrderRewardEntry')
    expectGutter(host, card)
    const s = css(card)
    expect(s.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(s.borderTopLeftRadius).toBe('12px')
    expect([s.paddingTop, s.paddingLeft]).toEqual(['9px', '15px'])
    expect(card.getBoundingClientRect().height).toBeCloseTo(45, 0)
    const icon = screen.container.querySelector('img') as HTMLElement
    expect(Math.round(icon.getBoundingClientRect().width)).toBe(27)
    const title = screen.getByText('叮咚鱼塘奖励', { exact: true }).element()
    expect(title.getBoundingClientRect().left - icon.getBoundingClientRect().right).toBeCloseTo(6, 0)
    expect(font(title)).toEqual(['14px', '16px', '400'])
  })

  it('「20g饲料待领取」14/16/400，「20g」#FF3133（25708:176018 runs）、其余 #1A1A1A；后面向右箭头 16，间距 3（25708:176017 gap 3）', async () => {
    const { screen } = await renderBlock('OrderRewardEntry')
    const highlight = screen.getByText('20g', { exact: true }).element()
    expect(css(highlight).color).toBe('rgb(255, 49, 51)')
    const rest = screen.getByText('饲料待领取', { exact: true }).element()
    expect(css(rest).color).toBe('rgb(26, 26, 26)')
    expect(font(rest)).toEqual(['14px', '16px', '400'])
    // 箭头（25708:176019：组件 12431:52144 旋转 180°＝向右）与文字的间距 3（25708:176017 gap 3）
    const icon = rest.parentElement!.parentElement!.querySelector('[data-ddmc-component="Icon"]') as HTMLElement
    const reference = await render(<Icon name="Right 2" size={16} />)
    expect(icon.innerHTML, '与 ui Icon「Right 2」16 同一个图形').toBe(reference.container.querySelector('[data-ddmc-component="Icon"]')!.innerHTML)
    expect(Math.round(icon.getBoundingClientRect().width), '箭头 16').toBe(16)
    expect(icon.getBoundingClientRect().left - rest.getBoundingClientRect().right).toBeCloseTo(3, 0)
  })
})

describe('AdSlot（「广告位」25708:176020，组件 10079:53892）', () => {
  it('白底 r=12 裁切、高 75（372 宽时）、左右各留 9；默认图是帧里的占位（25708:176020 导出）', async () => {
    const { host, card } = await renderBlock('AdSlot')
    expectGutter(host, card)
    expect(css(card).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(css(card).borderTopLeftRadius).toBe('12px')
    expect(css(card).overflow).toBe('hidden')
    const img = card.querySelector('img') as HTMLImageElement
    await expect.poll(() => img.complete && img.naturalWidth > 0).toBe(true)
    expect(card.getBoundingClientRect().height).toBeCloseTo(75, 0)
  })
})
