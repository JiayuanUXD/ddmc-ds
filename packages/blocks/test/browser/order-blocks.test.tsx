// 接手 T11（复验收重要-2、重要-3、次要-2，§5 第 1–2 条）：三个订单楼层按 Figma 节点重做后的视觉与布局断言。
// 期望值一律取自 T10 的取数清单 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md
// （文件 AJikPirZmrpaP59L6Gqhnn「DDMC APP UI Kits」），用例名写节点 id，数值写死在断言里——改实现不许顺手改这里。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext } from '../../src/index.js'

// 参考机型（layout.screen，D-7：390×844）：视口一律取设计变量（tools/structure/test/device-viewport.test.ts 守着）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
/** D-7 之前的参考机型宽度：楼层不许依赖容器恰好是 390（复验收重要-2：原来写死 372px） */
const LEGACY_WIDTH = 375
/** 两帧内容容器左右内边距 9（提单页 Frame 59 25720:188897 pad=0/9/0/9，订单详情「信息」25708:175996 pad=9） */
const GUTTER = 9

function variantProps(block: string, variant: string): Record<string, unknown> {
  const contract = contracts.find((c) => c.name === block)
  const found = contract?.variants?.find((v) => v.name === variant)
  if (!found) throw new Error(`${block} 没有变体 ${variant}`)
  return found.props as Record<string, unknown>
}

/** 在给定宽度的容器里渲染一个变体；返回容器与卡片（楼层根节点是负责页面边距的外包 div，卡片是它的第一个子元素，P3-R15） */
async function renderIn(block: string, variant: string, width: number = DEVICE.width) {
  await page.viewport(DEVICE.width, DEVICE.height)
  const props = blocks[block]!.props.parse(variantProps(block, variant))
  const screen = await render(
    <div style={{ width: `${width}px` }}>{blocks[block]!.render(props, demoBlockContext(`${block}-${variant}-order-blocks`))}</div>,
  )
  const host = screen.container.firstElementChild as HTMLElement
  const card = host.firstElementChild!.firstElementChild as HTMLElement
  return { screen, host, card, props: props as Record<string, unknown> }
}

const css = (el: Element) => getComputedStyle(el)
const px = (v: string) => Number.parseFloat(v)

/** Large 描边按钮（帧实例覆盖值，D-2 以帧为准）：描边 #CCCCCC 0.5 内侧、无填充、文字 #1A1A1A 14/16/400、高 30、全圆角。
 * 描边在 Figma 里是内侧描边（sa=INSIDE），实现用 inset box-shadow 0.5px 画：用 CSS border 时 Chromium 在 1 倍屏上把 0.5px 取整成 1px，
 * 而 hit-area-* 的 ::before 只覆盖 padding box，左右各缺 1px，触控探针的右侧两角会落到卡片上（接手 T11 实测）。 */
function expectOutlineButton(el: Element, name: string) {
  const s = css(el)
  expect(s.boxShadow, `${name} 内侧描边 0.5px #CCCCCC`).toBe('rgb(204, 204, 204) 0px 0px 0px 0.5px inset')
  expect(s.borderTopWidth, `${name} 不用 border 画描边`).toBe('0px')
  expect(s.backgroundColor, `${name} 背景透明`).toBe('rgba(0, 0, 0, 0)')
  expect(s.backgroundImage, `${name} 没有渐变`).toBe('none')
  expect(s.color, `${name} 文字 #1A1A1A`).toBe('rgb(26, 26, 26)')
  expect([s.fontSize, s.lineHeight, s.fontWeight], `${name} 文字 14/16/400`).toEqual(['14px', '16px', '400'])
  expect(el.getBoundingClientRect().height, `${name} 高 30`).toBeCloseTo(30, 0)
  expect(px(s.borderTopLeftRadius), `${name} 全圆角（r=100）`).toBeGreaterThanOrEqual(15)
}

describe('三个订单楼层不写死宽度：390 与 375 两种容器下卡片左右都留 9（复验收重要-2；25720:188897、25708:175996）', () => {
  const cases: Array<[string, string]> = [
    ['OrderActionBar', 'delivering'],
    ['OrderItem', 'default'],
    ['OrderItemCorridor', 'default'],
  ]
  for (const [block, variant] of cases) {
    for (const width of [DEVICE.width, LEGACY_WIDTH]) {
      it(`${block}／${variant}：容器宽 ${width} 时卡片左 = 容器左 + 9、右 = 容器右 − 9`, async () => {
        const { host, card } = await renderIn(block, variant, width)
        const h = host.getBoundingClientRect()
        const c = card.getBoundingClientRect()
        expect(Math.abs(c.left - (h.left + GUTTER)), `左边距（卡片 ${c.left}，容器 ${h.left}）`).toBeLessThanOrEqual(0.5)
        expect(Math.abs(h.right - GUTTER - c.right), `右边距（卡片 ${c.right}，容器 ${h.right}）`).toBeLessThanOrEqual(0.5)
      })
    }
  }
})

describe('OrderActionBar 按「订单操作」10204:23480 与帧实例 25708:176003 还原（复验收重要-3）', () => {
  it('配送中（25708:176003）：「再来一单」「分享」「催单」都是描边按钮（I25708:176003;10204:23451/23453/23454）', async () => {
    const { screen } = await renderIn('OrderActionBar', 'delivering')
    for (const name of ['再来一单', '分享', '催单']) expectOutlineButton(screen.getByRole('button', { name }).element(), name)
  })

  it('待支付（组件母版默认）：只有「去支付」是实心 gradient.brand 白字（10204:23454），另两个是描边按钮', async () => {
    const { screen, props } = await renderIn('OrderActionBar', 'pending-payment')
    for (const name of ['分享', '修改订单信息']) expectOutlineButton(screen.getByRole('button', { name }).element(), name)
    const pay = screen.getByRole('button', { name: `去支付${String(props.payCountdown)}` }).element()
    const s = css(pay)
    expect(s.backgroundImage).toContain('linear-gradient')
    expect(s.backgroundImage).toContain('rgb(36, 214, 78)') // #24D64E
    expect(s.backgroundImage).toContain('rgb(45, 186, 89)') // #2DBA59
    expect(s.color).toBe('rgb(255, 255, 255)')
    expect([s.fontSize, s.lineHeight, s.fontWeight]).toEqual(['14px', '16px', '400'])
    expect(pay.getBoundingClientRect().height).toBeCloseTo(30, 0)
  })

  it('状态标题 16/18/500 #1A1A1A（10204:23440）；说明文字 14/16/400 #808080（10204:23446）', async () => {
    const { screen, props } = await renderIn('OrderActionBar', 'delivering')
    const title = css(screen.getByText(String(props.statusTitle)).element())
    expect([title.fontSize, title.lineHeight, title.fontWeight, title.color]).toEqual(['16px', '18px', '500', 'rgb(26, 26, 26)'])
    const note = css(screen.getByText(String(props.statusNote)).element())
    expect([note.fontSize, note.lineHeight, note.fontWeight, note.color]).toEqual(['14px', '16px', '400', 'rgb(128, 128, 128)'])
  })

  it('提示条 Notice 图标颜色用订单楼层自己的组件值 order-action-bar.tip-icon（I10204:23441;1017:47507;1041:23903 #2FB157），不借用 faq.*（T11 评审 Minor 3）', async () => {
    const { screen, props } = await renderIn('OrderActionBar', 'pending-payment')
    const tipRow = screen.getByText(String(props.tip), { exact: true }).element().parentElement!
    const iconWrap = tipRow.firstElementChild as HTMLElement
    expect(iconWrap.getAttribute('style') ?? '').toContain('--order-action-bar-tip-icon')
    expect(iconWrap.getAttribute('style') ?? '').not.toContain('--faq-')
    expect(css(iconWrap).color).toBe('rgb(46, 176, 87)')
  })

  it('追加商品胶囊（25929:24272/24273）：渐变背景、全圆角、高 30，商品切图（25929:24274）与「免配送费」角标（25929:24295）都加载成功', async () => {
    const { screen } = await renderIn('OrderActionBar', 'delivering-add-items')
    const pill = screen.getByRole('button', { name: '追加商品' }).element() as HTMLElement
    const s = css(pill)
    expect(s.backgroundImage).toContain('linear-gradient')
    expect(s.borderTopLeftRadius).toBe('9999px')
    expect(pill.getBoundingClientRect().height).toBeCloseTo(30, 0)
    const imgs = [...pill.querySelectorAll('img')]
    expect(imgs.length, '切图与角标两张图').toBe(2)
    for (const img of imgs) await expect.poll(() => img.complete && img.naturalWidth > 0, { timeout: 5000 }).toBe(true)
  })

  it('每个状态变体渲染的按钮文案与 Figma 一致（待支付＝组件母版 10204:23480，配送中＝帧实例 25708:176003；追单由布尔属性 Show 追单按钮#25929:2 控制）', async () => {
    const FIGMA_BUTTONS: Record<string, (props: Record<string, unknown>) => string[]> = {
      pendingPayment: (p) => ['分享', '修改订单信息', `去支付${String(p.payCountdown ?? '')}`],
      delivering: () => ['再来一单', '分享', '催单'],
    }
    const contract = contracts.find((c) => c.name === 'OrderActionBar')!
    expect(contract.variants!.length).toBeGreaterThan(0)
    for (const variant of contract.variants!) {
      const { card, props } = await renderIn('OrderActionBar', variant.name)
      const expected = [...FIGMA_BUTTONS[String(props.state)]!(props), ...(props.showAddItems ? ['追加商品'] : [])]
      const rendered = [...card.querySelectorAll('button')]
        .map((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim())
        .filter((t) => t !== '更多' && !t.startsWith('超时补偿'))
      expect(rendered, `变体 ${variant.name}`).toEqual(expected)
    }
  })
})

describe('OrderItem 按「商品卡片」10204:25180 与帧实例 25708:176022…176027 还原（复验收重要-3、补充）', () => {
  it('「申请退款」（10204:24262）「加购物车」（10204:24263）是同样的描边按钮', async () => {
    const { screen } = await renderIn('OrderItem', 'with-refund')
    expectOutlineButton(screen.getByRole('button', { name: '申请退款' }).element(), '申请退款')
    expectOutlineButton(screen.getByRole('button', { name: '加购物车' }).element(), '加购物车')
  })

  it('商品图 75×75、圆角 9（25929:18724）；标题 14/16/400（10204:24219）；没有划线价', async () => {
    const { screen, card, props } = await renderIn('OrderItem', 'default')
    const first = (props.items as Array<{ title: string }>)[0]!
    const imageButton = screen.getByRole('button', { name: `查看${first.title}` }).element()
    const r = imageButton.getBoundingClientRect()
    expect([Math.round(r.width), Math.round(r.height)]).toEqual([75, 75])
    expect(css(imageButton).borderTopLeftRadius).toBe('9px')
    const title = css(screen.getByText(first.title).element())
    expect([title.fontSize, title.lineHeight, title.fontWeight]).toEqual(['14px', '16px', '400'])
    expect(card.querySelectorAll('s, del').length, '帧里价格列没有划线价').toBe(0)
  })

  it('「还有 N 种商品」行（25708:176028）与费用行（25708:176031…176035）存在时渲染', async () => {
    const { screen, props } = await renderIn('OrderItem', 'default')
    expect(screen.getByRole('button', { name: String(props.moreText) }).element()).toBeTruthy()
    for (const row of props.feeRows as Array<{ label: string; value: string }>) {
      // 配送费、包装费的金额相同（都是 ¥5.00），按费用名找到那一行，再核对同一行里的金额
      const label = screen.getByText(row.label, { exact: true }).element()
      expect(label.parentElement!.textContent, `费用行「${row.label}」`).toBe(`${row.label}${row.value}`)
    }
  })

  it('附加区顺序按母版「提示」10204:24266：提示条（10204:24267 y=0、10204:24274 y=38）在前，小贴士（10204:24280 y=76）在后（T11 评审 Minor 1）', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const props = blocks.OrderItem!.props.parse({
      items: [
        {
          id: 'both',
          title: '同时有提示条与小贴士的商品',
          image: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
          paidPrice: '实付￥1.00',
          quantityText: '数量: 1',
          tip: '小贴士文案',
          hints: [{ tag: '称重退差价', text: '提示条文案' }],
        },
      ],
    })
    const screen = await render(<div>{blocks.OrderItem!.render(props, demoBlockContext('OrderItem-order-check'))}</div>)
    const hint = screen.getByText('提示条文案', { exact: true }).element()
    const tip = screen.getByText('小贴士文案', { exact: true }).element()
    expect(hint.compareDocumentPosition(tip) & Node.DOCUMENT_POSITION_FOLLOWING, '小贴士应在提示条之后').toBeTruthy()
  })
})

describe('OrderItemCorridor 按「甬道商卡」4470:134365 与帧实例 25720:188929 还原（补充）', () => {
  it('温层标签（I25720:188929;4470:134379;2861:6352）背景是 #3F72F2→#265BE1 渐变', async () => {
    const { screen } = await renderIn('OrderItemCorridor', 'default')
    const bg = css(screen.getByText('冰鲜').element()).backgroundImage
    expect(bg).toContain('rgb(63, 114, 242)')
    expect(bg).toContain('rgb(38, 91, 225)')
  })

  it('「查看更多」左侧阴影：Figma 图层模糊 LAYER_BLUR 14 是半径，CSS blur() 取标准差 = 半径 ÷ 2 → blur(7px)（I25720:188929;10232:95916;2977:11736，T11 评审 Minor 2）', async () => {
    const { screen, props } = await renderIn('OrderItemCorridor', 'default')
    const more = screen.getByText(String(props.totalText), { exact: true }).element().parentElement!
    const filters = [...more.querySelectorAll('[aria-hidden="true"]')].map((el) => css(el).filter).filter((f) => f !== 'none')
    expect(filters).toEqual(['blur(7px)'])
  })

  it('「共 N 件」12/14/400 #808080（I25720:188929;10232:95919）', async () => {
    const { screen, props } = await renderIn('OrderItemCorridor', 'default')
    const s = css(screen.getByText(String(props.totalText), { exact: true }).element())
    expect([s.fontSize, s.lineHeight, s.fontWeight, s.color]).toEqual(['12px', '14px', '400', 'rgb(128, 128, 128)'])
  })

  it('商品条可横向滑动、末尾留出「共 N 件」的宽度：每件商品都能在某个滚动位置被点到，不会一直压在「共 N 件」下面（接手 T16 逐页点击发现第 8 件永远点不到）', async () => {
    const { screen, props } = await renderIn('OrderItemCorridor', 'default')
    const items = (props.items as Array<{ title: string }>).map((it) => screen.getByRole('button', { name: `查看${it.title}` }).elements())
    const buttons = [...new Set(items.flat())]
    expect(buttons.length, '每件商品一个按钮').toBe((props.items as unknown[]).length)
    const strip = buttons[0]!.parentElement!
    expect(css(strip).overflowX, '商品条可横向滚动').toBe('auto')
    const max = strip.scrollWidth - strip.clientWidth
    expect(max, '商品比可视宽度多，需要能滑动').toBeGreaterThan(0)
    const reached = new Set<Element>()
    for (let left = 0; ; left = Math.min(left + 9, max)) {
      strip.scrollLeft = left
      for (const b of buttons) {
        const r = b.getBoundingClientRect()
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        if (hit && b.contains(hit)) reached.add(b)
      }
      if (left === max) break
    }
    const missed = buttons.filter((b) => !reached.has(b)).map((b) => `${b.getAttribute('aria-label')}#${buttons.indexOf(b) + 1}`)
    expect(missed, '在任何滚动位置都点不到的商品').toEqual([])
  })

  it('标题「送达时间」（I25720:188929;4470:134368）是纯文字，不是按钮', async () => {
    const { screen, props } = await renderIn('OrderItemCorridor', 'default')
    expect(screen.getByText(String(props.title), { exact: true }).element().closest('button')).toBeNull()
  })
})
