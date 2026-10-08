// 接手 T13（复验收重要-4：订单详情结构与帧不符；重要-9：「更多」与按钮组只弹 toast；§5 第 3 条：「已送达」显示「催单」、
// 时间轴与预计送达时间不一致；D-2 按帧补齐）：真实订单详情页（content/pages/order-detail）按 Figma AJikPirZmrpaP59L6Gqhnn
// 帧「订单详情_配送中」25708:175995 的模块顺序渲染，绑定按 P9 都有真实动作，没有设计去向的控件不绑定。
// 取数依据：docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md §1.2、§2.1。
//   帧里的模块顺序（「信息」25708:175996 自上而下）：状态行 25708:175997 → 通知条 25708:176002 → 订单操作 25708:176003 →
//   小哥面板 25708:176004 → 预约时间/收货地址 25708:176005 → 鱼塘 25708:176008 → 广告位 25708:176020 → 商品信息 25708:176021。
// 页面状态（Q7 取 C，设计负责人授权按推荐执行）：「订单操作」10204:23480 只有待支付（组件母版默认）与配送中（帧实例）两份有出处，
// 默认态＝配送中，命名状态只有 pendingPayment（待支付）。
import { describe, expect, it } from 'vitest'
import type { RenderResult } from 'vitest-browser-react'
import mock from '../../../../content/mocks/order-detail.json'
import { pageConfigSchema } from '../../src/schema.js'
import { renderPageConfig, renderRealPage } from './real-page.js'

const bodyText = (screen: RenderResult) => screen.container.ownerDocument.body.textContent ?? ''

function blockOrder(screen: RenderResult): string[] {
  return [...screen.container.querySelectorAll('[data-ddmc-block]')].map((el) => el.getAttribute('data-ddmc-block')!)
}

function blockEl(screen: RenderResult, name: string): HTMLElement {
  const el = screen.container.querySelector(`[data-ddmc-block="${name}"]`) as HTMLElement | null
  if (!el) throw new Error(`页面里没有楼层 ${name}`)
  return el
}

/** 订单操作卡片下半行（Frame 375318 10218:113045）右侧按钮组（Frame 42504 10204:23449）里各按钮的文字，从左到右 */
function actionButtons(screen: RenderResult): string[] {
  const card = blockEl(screen, 'OrderActionBar').firstElementChild!.firstElementChild!
  const group = card.lastElementChild!.lastElementChild!
  return [...group.children].map((el) => (el.textContent ?? '').trim())
}

/** 「实付￥17.90/份」「赠品」→ 分；「¥88.88」「-¥50.00」→ 分（整数，避免浮点误差） */
function cents(text: string): number {
  if (text === '赠品') return 0
  const m = /(-)?[¥￥](\d+)\.(\d{2})/.exec(text)
  if (!m) throw new Error(`读不出金额：${text}`)
  return (m[1] ? -1 : 1) * (Number(m[2]) * 100 + Number(m[3]))
}

/** 「数量: 2份」→ 2 */
function quantity(text: string): number {
  const m = /数量:\s*(\d+)/.exec(text)
  if (!m) throw new Error(`读不出数量：${text}`)
  return Number(m[1])
}

/** 「HH:MM」→ 当天分钟数 */
function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h! * 60 + m!
}

describe('真实订单详情页（content/pages/order-detail）按帧 25708:175995 补齐', () => {
  it('楼层顺序等于帧里的模块顺序：OrderStatusHeader、PageNotice、OrderActionBar、OrderRiderPanel、OrderInfoRows、OrderRewardEntry、AdSlot、OrderItem', async () => {
    const screen = await renderRealPage('order-detail')
    expect(blockOrder(screen)).toEqual(['OrderStatusHeader', 'PageNotice', 'OrderActionBar', 'OrderRiderPanel', 'OrderInfoRows', 'OrderRewardEntry', 'AdSlot', 'OrderItem'])
  })

  it('页面里没有 OrderTimeline、PriceEstimate、Faq（帧里没有时间轴、价格预估与常见问题）', async () => {
    const screen = await renderRealPage('order-detail')
    for (const name of ['OrderTimeline', 'PriceEstimate', 'Faq']) expect(screen.container.querySelector(`[data-ddmc-block="${name}"]`), name).toBeNull()
  })

  it('标题栏：标题「订单详情」（帧里「标题」25708:176042 是 op=0 的占位文字），右侧客服图标 Headphones（25708:176044）；返回 → navigate profile', async () => {
    const screen = await renderRealPage('order-detail')
    const nav = screen.container.querySelector('[data-ddmc-component="NavBar"]') as HTMLElement
    expect(nav.textContent).toContain('订单详情')
    expect(nav.querySelector('[data-part="service"] [data-ddmc-component="Icon"]'), '右侧有客服图标').toBeTruthy()
    await screen.getByRole('button', { name: '返回' }).click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 profile')).toBe(true)
  })

  it('默认态：状态「配送中」（25708:175998）；操作栏按钮组等于帧实例「配送中」：再来一单、分享、催单（I25708:176003;10204:23451/23453/23454）', async () => {
    const screen = await renderRealPage('order-detail')
    expect(blockEl(screen, 'OrderStatusHeader').textContent).toContain('配送中')
    expect(actionButtons(screen)).toEqual(['再来一单', '分享', '催单'])
    expect(blockEl(screen, 'OrderRiderPanel').textContent).toContain('丁小咚')
  })

  it('mock 里的时间自洽：状态标题「预计 HH:MM 前」落在预约时间段里（晚于开始、不晚于结束）', () => {
    const predicted = /预计(\d{1,2}:\d{2})前/.exec(mock.actionBar.statusTitle)
    expect(predicted, `状态标题里读不出预计送达时间：${mock.actionBar.statusTitle}`).toBeTruthy()
    const reserve = mock.infoRows.rows.find((r) => r.label === '预约时间')!
    const window = /(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/.exec(reserve.value)
    expect(window, `预约时间里读不出时间段：${reserve.value}`).toBeTruthy()
    const [start, end, at] = [minutes(window![1]!), minutes(window![2]!), minutes(predicted![1]!)]
    expect(start).toBeLessThan(at)
    expect(at).toBeLessThanOrEqual(end)
  })

  it('mock 里的金额按整数分算对：每件实付 × 数量求和 + 折叠的第 7 种商品 1990 分 = 商品金额；商品金额 + 配送费 + 包装费 + 优惠券（负数）= 实付金额', () => {
    const lines = mock.items.items.map((item) => cents(item.paidPrice) * quantity(item.quantityText))
    const fee = (label: string) => cents(mock.items.feeRows.find((r) => r.label === label)!.value)
    // 「还有1种商品」25708:176028 折叠的那一件：帧里没有展开态设计，金额只体现在商品金额里（算式写在
    // docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t13-order-detail/README.md「金额」一条；JSON mock 写不了说明）
    expect(lines.reduce((a, b) => a + b, 0) + 1990).toBe(fee('商品金额'))
    expect(fee('商品金额') + fee('配送费') + fee('包装费') + fee('优惠券')).toBe(fee('实付金额'))
    expect(mock.items.moreText).toBe('还有1种商品')
  })

  it('命名状态只有 pendingPayment（待支付）：「订单操作」10204:23480 只有待支付与配送中两份，没有「已送达」（Q7 取 C）', async () => {
    const { pageConfigSchema } = await import('../../src/schema.js')
    const raw = (await import('../../../../content/pages/order-detail/page.json')).default
    expect(Object.keys(pageConfigSchema.parse(raw).states ?? {})).toEqual(['pendingPayment'])
  })

  it('待支付态：操作栏按钮组等于组件母版默认：分享、修改订单信息、去支付02:03（10204:23451/23453/23454）；状态「待支付」；小哥面板不可见；没有「催单」', async () => {
    const screen = await renderRealPage('order-detail', 'pendingPayment')
    expect(actionButtons(screen)).toEqual(['分享', '修改订单信息', '去支付02:03'])
    expect(blockEl(screen, 'OrderStatusHeader').textContent).toContain('待支付')
    expect(screen.container.querySelector('[data-ddmc-block="OrderRiderPanel"]'), '待支付时没有骑手，小哥面板按页面变量隐藏').toBeNull()
    expect(bodyText(screen).includes('催单')).toBe(false)
  })

  it('「催单」只在配送中出现：默认态有、待支付态没有', async () => {
    const delivering = await renderRealPage('order-detail')
    expect(actionButtons(delivering)).toContain('催单')
    await delivering.unmount()
    const pending = await renderRealPage('order-detail', 'pendingPayment')
    expect(actionButtons(pending)).not.toContain('催单')
  })

  it('「详细信息」→ 打开 orderTracking 占位浮层', async () => {
    const screen = await renderRealPage('order-detail')
    await screen.getByRole('button', { name: /详细信息/ }).click()
    await expect.poll(() => bodyText(screen).includes('占位：履约轨迹')).toBe(true)
  })

  it('「在线联系」「拨打电话」→ 打开 riderContact 占位浮层', async () => {
    const chat = await renderRealPage('order-detail')
    await chat.getByRole('button', { name: /在线联系/ }).click()
    await expect.poll(() => bodyText(chat).includes('占位：联系配送员')).toBe(true)
    await chat.unmount()
    const call = await renderRealPage('order-detail')
    await call.getByRole('button', { name: /拨打电话/ }).click()
    await expect.poll(() => bodyText(call).includes('占位：联系配送员')).toBe(true)
  })

  it('「更多」没有设计去向（Q7）：渲染成不可交互文字，不是 button', async () => {
    const screen = await renderRealPage('order-detail')
    const more = screen.getByText('更多', { exact: true }).element()
    expect(more.closest('button')).toBeNull()
    expect(more.closest('[role="button"]')).toBeNull()
  })

  it('没有设计去向的控件都不绑定：分享、催单、超时补偿、去开启、鱼塘、广告位、还有1种商品、客服都不是 button', async () => {
    const screen = await renderRealPage('order-detail')
    for (const name of ['分享', '催单', '超时补偿', '去开启', '还有1种商品']) {
      expect(screen.getByRole('button', { name: new RegExp(name) }).elements(), name).toHaveLength(0)
    }
    expect(blockEl(screen, 'OrderRewardEntry').querySelector('button, [role="button"]'), '鱼塘').toBeNull()
    expect(blockEl(screen, 'AdSlot').querySelector('button, [role="button"]'), '广告位').toBeNull()
    expect(screen.getByRole('button', { name: '客服' }).elements(), '客服').toHaveLength(0)
  })

  it('「再来一单」→ navigate cart；点商品图 → navigate product-detail', async () => {
    const screen = await renderRealPage('order-detail')
    await screen.getByRole('button', { name: '再来一单' }).click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 cart')).toBe(true)
    await screen.getByRole('button', { name: `查看${mock.items.items[0]!.title}` }).click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 product-detail')).toBe(true)
  })

  it('「加购物车」是真实状态变化：绑定 increment 页面变量 cartCount（不是只弹 toast），点了弹「已加入购物车」', async () => {
    const raw = (await import('../../../../content/pages/order-detail/page.json')).default as {
      vars?: Record<string, unknown>
      slots: { content: Array<{ id: string; on?: Record<string, Array<{ action: string; var?: string }>> }> }
    }
    const binding = raw.slots.content.find((e) => e.id === 'orderItem')!.on!.addToCartPress!
    expect(binding.map((a) => a.action)).toEqual(['increment', 'toast'])
    expect(binding[0]!.var).toBe('cartCount')
    expect(raw.vars, '页面声明了 cartCount').toHaveProperty('cartCount')
    // 行为层面（接手 T14 修复轮）：在真实页面里点「加购物车」，读页面变量 cartCount 的显示值。cartCount 在帧里没有显示位置，
    // 测试派生一份配置：只把「小哥面板」的未读角标 unreadCount 改成 { $var: 'cartCount' } 当作探针（为 0 时不显示），
    // 其余（含 orderItem 的 addToCartPress 绑定）与 page.json 原样相同——点击链路「按钮 → 楼层事件 → 引擎动作 → 页面变量」全程是真的
    const config = pageConfigSchema.parse(raw)
    expect(config.vars?.cartCount, '初值 0').toBe(0)
    const probe = structuredClone(config)
    const rider = probe.slots.content!.find((e) => e.id === 'orderRiderPanel')!
    rider.props = { ...(mock.rider as Record<string, unknown>), unreadCount: { $var: 'cartCount' } }
    const screen = await renderPageConfig(probe, 'order-detail（cartCount 探针）')
    const badge = () => blockEl(screen, 'OrderRiderPanel').querySelector('[data-ddmc-component="Badge"]')?.textContent ?? null
    expect(badge(), '0 时角标不显示').toBeNull()
    const addToCart = screen.getByRole('button', { name: '加购物车' }).first()
    await addToCart.click()
    await expect.poll(badge, { message: '点一次后 cartCount = 1' }).toBe('1')
    await expect.poll(() => bodyText(screen).includes('已加入购物车')).toBe(true)
    await addToCart.click()
    await expect.poll(badge, { message: '点两次后 cartCount = 2' }).toBe('2')
  })

  it('通知条关闭后真的不显示（页面变量 noticeVisible）', async () => {
    const screen = await renderRealPage('order-detail')
    await screen.getByRole('button', { name: '关闭通知' }).click()
    await expect.poll(() => screen.container.querySelector('[data-ddmc-block="PageNotice"]')?.textContent ?? '').toBe('')
  })

  it('待支付态「去支付」→ navigate 收银台（帧里没有收银台设计，导出页如实提示「将跳转到 收银台」）', async () => {
    const screen = await renderRealPage('order-detail', 'pendingPayment')
    await screen.getByRole('button', { name: /^去支付/ }).click()
    await expect.poll(() => bodyText(screen).includes('将跳转到 收银台')).toBe(true)
  })
})
