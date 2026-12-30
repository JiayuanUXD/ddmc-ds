// 接手 T4（评审 I6：阶段 5 楼层与订单楼层没有「点击 → 事件载荷」测试）：一张用例表，每条写明楼层、变体、要点的目标
// （按可访问名称找，名称是渲染变体后按实际读出来的）、应发出的事件与载荷（按契约写出具体值）。两组测试：
// 1. 完整性：COVERED_BLOCKS 里每个楼层，契约里的每个事件都至少有一条用例（新事件不会漏掉）；
// 2. 真实点击：渲染变体（demoBlockContext 让每个事件都有绑定，控件都是可交互形态），点目标，断言 emit 恰好被调用一次、
//    事件名与载荷都对，载荷还要能过契约里这个事件的 payload schema；
// 3. 键盘（主会话追加）：同一目标聚焦后按 Enter（checkbox 按空格），断言同样的事件与载荷——目标必须真的能获得焦点。
//
// 后续任务要维护（计划 Task 4 Interfaces）：改动或新建楼层的任务必须把楼层加进 COVERED_BLOCKS，并给它的每个事件至少一条用例。
// OrderTimeline 已按 Q8 A 删除（接手 T13），这里的用例一并删掉；原位置改成注释行，不挪动其它各行的行号。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

interface PayloadCase {
  activationKey?: string
  block: string // 契约名
  variant?: string // 默认第一个变体
  props?: Record<string, unknown> // 需要时覆盖变体 props（先过楼层自己的 props schema）
  target: { role: 'button' | 'checkbox' | 'tab' | 'radio' | 'switch' | 'menuitem'; name: string | RegExp } // 接手 T12 加 switch（CheckoutPriceDetail 的余额开关）
  event: string
  payload?: Record<string, unknown> // 没有载荷的事件不写
}

export const COVERED_BLOCKS: readonly string[] = [
  // 接手 T4 另加 BottomActionBar（它透传的 AddToCartBar 回调本任务改了名）；修复轮 1（评审 I-1）再加本任务改过交互元素的六个楼层——写在同一行，不挪动下面各行（各 rules.md 按行号引用）
  'BottomActionBar', 'ProductGallery', 'ProductSummary', 'PromoBar', 'ServiceBar', 'ReviewArea', 'IngredientNutrition', 'HomeHeader', 'SoulRecipe', 'QualityTraceability', 'Faq', // 整体评审 Minor-5 加后四个（用例在文件末尾 reviewFixCases）
  'CategoryHeader',
  'CategoryView',
  'CartHeader',
  'CartItemGroup',
  'CartSettleBar', 'CouponList', // 接手 T7 加 CouponList（用例在文件末尾 couponListCases，不挪动下面各行的行号）
  'ProfileHeader', 'ProfileBenefitBar', 'ProfileAdRow', // 接手 T9 新建的两个楼层写在同一行，不挪动下面各行的行号
  'ProfileOrderBelt',
  'ProfileServiceGrid',
  'CheckoutAddressDelivery', 'PageNotice', 'CheckoutMemberCard', 'CheckoutPriceDetail', // 接手 T12 新建的三个楼层写在同一行，不挪动下面各行的行号
  'CheckoutPayBar',
  'OrderStatusHeader', 'OrderRiderPanel', 'OrderRewardEntry', 'AdSlot', // 接手 T13：替换已删除的 OrderTimeline 这一行（OrderInfoRows 是纯展示、没有事件，不列入）
  'OrderActionBar',
  'OrderItem',
  'OrderItemCorridor',
]

/** 变体 props 里的某个数组字段（用例需要把列表缩到只剩一项、让目标的可访问名称唯一时用） */
function variantList(block: string, variant: string, field: string): unknown[] {
  const props = contracts.find((c) => c.name === block)?.variants?.find((v) => v.name === variant)?.props
  const list = props?.[field]
  if (!Array.isArray(list)) throw new Error(`${block} 变体 ${variant} 没有数组字段 ${field}`)
  return list
}

const LISTED_CASES: PayloadCase[] = [
  // BottomActionBar（变体 default：角标 2）。「购物车」要整名匹配，否则会连「加入购物车」一起命中
  { block: 'BottomActionBar', target: { role: 'button', name: '加入购物车' }, event: 'add' },
  { block: 'BottomActionBar', target: { role: 'button', name: /^购物车$/ }, event: 'cart' },
  { block: 'BottomActionBar', target: { role: 'button', name: '收藏' }, event: 'favorite' },
  { block: 'BottomActionBar', target: { role: 'button', name: 'AI助手' }, event: 'assistant' },

  // CategoryHeader（变体 default：选中「水产海鲜」）
  { block: 'CategoryHeader', target: { role: 'tab', name: '肉禽蛋' }, event: 'categorySelect', payload: { id: 'meat', label: '肉禽蛋' } }, // 接手 T7：一级分类改 role="tab" + aria-selected
  { block: 'CategoryHeader', target: { role: 'button', name: '请输入商品名称' }, event: 'searchPress' },
  { block: 'CategoryHeader', target: { role: 'button', name: /^全\s*部$/ }, event: 'allPress' },

  // CategoryView（变体 default：二级分类 推荐/新品/活鲜…，三级标签 全部/崇明好菜…，两件商品）
  { block: 'CategoryView', target: { role: 'tab', name: '活鲜' }, event: 'subCategoryChange', payload: { id: 'live', name: '活鲜' } },
  { block: 'CategoryView', target: { role: 'button', name: '崇明好菜' }, event: 'subTagChange', payload: { tag: '崇明好菜' } },
  { block: 'CategoryView', target: { role: 'button', name: '销量' }, event: 'sortChange', payload: { sort: 'sales' } },
  {
    block: 'CategoryView',
    target: { role: 'button', name: '上海崇明本地茼蒿 200g 查看商品详情' },
    event: 'productPress',
    payload: { id: 'p1', title: '上海崇明本地茼蒿 200g' },
  },
  {
    // 两件商品的加购按钮可访问名称都是「加入购物车」：只留第一件，名称才唯一
    block: 'CategoryView',
    props: { products: variantList('CategoryView', 'default', 'products').slice(0, 1) },
    target: { role: 'button', name: '加入购物车' },
    event: 'cartAdd',
    payload: { id: 'p1', title: '上海崇明本地茼蒿 200g', price: '6.90' },
  },

  // CartHeader（变体 default：还差 39 − 28.5 = 10.5 元）
  { block: 'CartHeader', target: { role: 'button', name: '叮咚长宁站' }, event: 'sitePress', payload: { siteName: '叮咚长宁站' } },
  { block: 'CartHeader', target: { role: 'button', name: '去凑单' }, event: 'addMorePress', payload: { neededAmount: 10.5 } },

  // CartItemGroup（变体 default：草莓 c1 数量 2、牛奶 c2 数量 1，都已勾选；with-expired 有 1 件失效商品）
  // 接手 T7：勾选改多选语义（role="checkbox"，复验收 §4 次要-6）；载荷带点击之后完整的 checkedIds（c1 取消 → 只剩 c2）
  { block: 'CartItemGroup', target: { role: 'checkbox', name: '勾选崇明生态草莓 500g 精装盒' }, event: 'itemCheck', payload: { id: 'c1', checked: false, checkedIds: ['c2'] } },
  // 接手 T7：载荷带点击之后完整的 quantities 与总件数（c1 2→3，c2 仍 1，总 4）
  { block: 'CartItemGroup', target: { role: 'button', name: '增加崇明生态草莓 500g 精装盒数量' }, event: 'itemQuantityChange', payload: { id: 'c1', quantity: 3, quantities: { c1: 3, c2: 1 }, totalQuantity: 4 } },
  { block: 'CartItemGroup', target: { role: 'button', name: '查看崇明生态草莓 500g 精装盒' }, event: 'itemPress', payload: { id: 'c1' } },
  { block: 'CartItemGroup', variant: 'with-expired', target: { role: 'button', name: '清空失效商品' }, event: 'clearExpired', payload: { count: 1 } },

  // CartSettleBar（computed：只勾了 c1，全选后两件都勾；default：已全选，3 件，合计 72.60）
  { block: 'CartSettleBar', variant: 'computed', target: { role: 'checkbox', name: '全选购物车所有商品' }, event: 'checkAll', payload: { checked: true, checkedIds: ['c1', 'c2'] } }, // 接手 T7：computed 只勾了 c1，全选后两件都勾
  { block: 'CartSettleBar', target: { role: 'button', name: '去结算(3)' }, event: 'settle', payload: { count: 3, total: '72.60' } },

  // ProfileHeader（变体 default：「我的」页过期会员态，接手 T9 重做；黑金卡、非会员态已按 Q4 删除）
  { block: 'ProfileHeader', target: { role: 'button', name: '豆芽儿 个人资料' }, event: 'avatarPress', payload: { nickname: '豆芽儿' } },
  { block: 'ProfileHeader', target: { role: 'button', name: '设置' }, event: 'settingsPress' },
  { block: 'ProfileHeader', target: { role: 'button', name: '立即开通' }, event: 'memberCardPress' },
  { block: 'ProfileHeader', target: { role: 'button', name: '通知' }, event: 'notificationPress' },
  // ProfileOrderBelt、ProfileBenefitBar（接手 T9 新建）、ProfileAdRow（接手 T9 新建）、ProfileServiceGrid，变体都是 default；用例正好占原来的 11 行，不挪动下面各条的行号
  { block: 'ProfileOrderBelt', target: { role: 'button', name: /待发货/ }, event: 'orderStatusPress', payload: { key: 'unshipped', label: '待发货' } },
  { block: 'ProfileOrderBelt', target: { role: 'button', name: /分拣中/ }, event: 'trackingPress' },
  { block: 'ProfileBenefitBar', target: { role: 'button', name: /优惠券/ }, event: 'itemPress', payload: { key: 'coupon', label: '优惠券' } },
  { block: 'ProfileAdRow', target: { role: 'button', name: /福利中心/ }, event: 'itemPress', payload: { key: 'welfare', label: '福利中心' } },
  { block: 'ProfileServiceGrid', target: { role: 'button', name: '收货地址' }, event: 'itemPress', payload: { id: 'address', label: '收货地址' } },

  // CheckoutAddressDelivery（接手 T12 按帧 25720:188907 重做，变体 default；配送时段改由 OrderItemCorridor 的 deliveryPress 承担，deliveryTimePress 删除）
  { block: 'CheckoutAddressDelivery', target: { role: 'button', name: '选择收货地址' }, event: 'addressPress' },
  { block: 'CheckoutAddressDelivery', target: { role: 'button', name: '站点自提' }, event: 'pickupTabPress' },

  // CheckoutPayBar（接手 T12 按帧 25720:189034 重做，变体 default：待支付 ¥88；帧里没有「明细」入口，detailPress 删除）
  { block: 'CheckoutPayBar', target: { role: 'button', name: '立即支付' }, event: 'payPress', payload: { amount: '88' } },
  // 接手 T12 新建的 PageNotice、CheckoutMemberCard、CheckoutPriceDetail 用例在文件末尾 t12Cases（不挪动下面各行的行号）

  // 接手 T13：原 OrderTimeline 的两条用例（contactRider、statusDetailPress）随楼层按 Q8 A 删除；
  // 这三行改成注释，不挪动下面各条与各 describe 的行号（各 rules.md 按行号引用本文件）。
  // 接手 T13 新建的 OrderStatusHeader、OrderRiderPanel、OrderRewardEntry、AdSlot 用例在文件末尾 t13Cases。

  // OrderActionBar（接手 T11 按 Figma 重做：按钮级事件、都没有载荷；pending-payment＝组件母版 10204:23480，delivering＝帧实例 25708:176003）
  { block: 'OrderActionBar', variant: 'delivering', target: { role: 'button', name: '更多' }, event: 'morePress' },
  { block: 'OrderActionBar', variant: 'delivering', target: { role: 'button', name: '再来一单' }, event: 'reorderPress' },
  { block: 'OrderActionBar', variant: 'delivering', target: { role: 'button', name: '分享' }, event: 'sharePress' },
  { block: 'OrderActionBar', variant: 'delivering', target: { role: 'button', name: '催单' }, event: 'urgePress' },
  { block: 'OrderActionBar', variant: 'delivering', target: { role: 'button', name: /^超时补偿/ }, event: 'compensationPress' },
  { block: 'OrderActionBar', variant: 'delivering-add-items', target: { role: 'button', name: '追加商品' }, event: 'addItemsPress' },
  { block: 'OrderActionBar', variant: 'pending-payment', target: { role: 'button', name: '修改订单信息' }, event: 'modifyPress' },
  { block: 'OrderActionBar', variant: 'pending-payment', target: { role: 'button', name: /^去支付/ }, event: 'payPress' },
  // OrderItem（接手 T11：变体 default 第一件 oi1；with-refund 只有一件商品，「申请退款」「加购物车」的名称才唯一）
  { block: 'OrderItem', target: { role: 'button', name: '查看恒都原切谷饲牛肉块 300g' }, event: 'itemPress', payload: { id: 'oi1' } },
  { block: 'OrderItem', variant: 'with-refund', target: { role: 'button', name: '申请退款' }, event: 'refundPress', payload: { id: 'oi1' } },
  { block: 'OrderItem', variant: 'with-refund', target: { role: 'button', name: '加购物车' }, event: 'addToCartPress', payload: { id: 'oi1' } },
  { block: 'OrderItem', target: { role: 'button', name: '还有1种商品' }, event: 'morePress' },

  // OrderItemCorridor（接手 T11：变体 default＝帧实例 25720:188929；标题「送达时间」不是控件，titlePress 已删除）
  { block: 'OrderItemCorridor', target: { role: 'button', name: '尽快送达（预计18:30）' }, event: 'deliveryPress' },
  { block: 'OrderItemCorridor', target: { role: 'button', name: '查看元气森林气泡水' }, event: 'itemPress', payload: { id: 'c1' } },
  { block: 'OrderItemCorridor', target: { role: 'button', name: '共10件' }, event: 'morePress' },
  // 接手 T11：以上三个订单楼层的用例写满原来的 22 行（第 126–147 行），不挪动下面各条与各 describe 的行号——
  // 各 rules.md 按行号引用本文件（「真实点击」:221、「键盘触发」:231 等）；
  // OrderActionBar 的 8 个事件、OrderItem 的 4 个事件、OrderItemCorridor 的 3 个事件各一条，完整性由下面「完整性」一组核对。

  // 以下是修复轮 1（评审 I-1）补的六个楼层，接在末尾，不挪动上面各条的行号
  // ProductGallery（变体 default：锚点「图片」选中、「视频」未选中，有养护手册）
  { block: 'ProductGallery', target: { role: 'button', name: '视频' }, event: 'anchorPress', payload: { anchor: '视频' } },
  { block: 'ProductGallery', target: { role: 'button', name: '养护手册' }, event: 'careGuidePress' },
  // ProductSummary（变体 default：腰封「有机汇」，两个关联规格、第一个选中）
  { block: 'ProductSummary', target: { role: 'button', name: '有机汇' }, event: 'beltPress' },
  { block: 'ProductSummary', target: { role: 'button', name: '元气绿洲0蔗糖红豆薏米水 680g/杯' }, event: 'specPress', payload: { spec: '元气绿洲0蔗糖红豆薏米水 680g/杯' } },
  // PromoBar、ServiceBar：整卡一个按钮，按卡里的一段文字找
  { block: 'PromoBar', target: { role: 'button', name: '第2件立享7.5折' }, event: 'press' },
  { block: 'ServiceBar', target: { role: 'button', name: '最快明日13:00-13:30送达' }, event: 'press' },
  // ReviewArea（变体 default）。精选评价卡是 role="button" 的 div，名称取自卡里全部文字（含「点赞」），所以点赞按钮要整名匹配
  { block: 'ReviewArea', target: { role: 'button', name: '近1个月好评率' }, event: 'headerPress' },
  { block: 'ReviewArea', target: { role: 'button', name: '分量足' }, event: 'tagPress', payload: { tag: '分量足' } },
  { block: 'ReviewArea', target: { role: 'button', name: '白萝卜非常新鲜' }, event: 'reviewPress', payload: { nickname: '叮咚优质买家' } },
  { block: 'ReviewArea', target: { role: 'button', name: /^点赞$/ }, event: 'like', payload: { nickname: '叮咚优质买家' } },
  // IngredientNutrition（变体 default：每100g / 每份，高亮配料「干酵母」）
  { block: 'IngredientNutrition', target: { role: 'button', name: '每份' }, event: 'specChange', payload: { spec: '每份' } },
  { block: 'IngredientNutrition', target: { role: 'button', name: '配料干净' }, event: 'cleanBadgePress' },
  { block: 'IngredientNutrition', target: { role: 'button', name: '营养特征说明' }, event: 'infoPress' },
  { block: 'IngredientNutrition', target: { role: 'button', name: '干酵母' }, event: 'ingredientPress', payload: { ingredient: '干酵母' } },
]; const CASES: PayloadCase[] = [...LISTED_CASES, ...couponListCases(), ...t8FollowupCases(), ...t12Cases(), ...t13Cases(), ...reviewFixCases(), ...cartUpdateCases(), ...couponUpdateCases()] // 接手 T7/T8/T12/T13：追加的用例在文件末尾（函数声明会提升），写在这一行，不挪动下面各行的行号

function contractOf(name: string) {
  const contract = contracts.find((c) => c.name === name)
  if (!contract) throw new Error(`没有契约 ${name}`)
  return contract
}

async function renderCase(c: PayloadCase) {
  await page.viewport(DEVICE.width, DEVICE.height)
  const contract = contractOf(c.block)
  const name = c.variant ?? (['CartItemGroup','CartSettleBar','CartHeader'].includes(c.block) ? 'default' : undefined)
  const variant = name ? contract.variants!.find((v) => v.name === name)! : contract.variants![0]!
  const props = blocks[c.block]!.props.parse({ ...(variant.props ?? {}), ...(c.props ?? {}) })
  const emit = vi.fn()
  const screen = await render(<div style={{paddingTop:c.block==='CartSettleBar'?`${DEVICE.height / 2}px`:undefined}}>{blocks[c.block]!.render(props, demoBlockContext(`${c.block}-payload`, emit))}</div>)
  return { contract, emit, target: page.getByRole(c.target.role, { name: c.target.name, exact: c.target.name === '用户反馈' }) }
}

function expectEmitted(c: PayloadCase, contract: ReturnType<typeof contractOf>, emit: ReturnType<typeof vi.fn>) {
  expect(emit, '恰好发出一次事件').toHaveBeenCalledTimes(1)
  if (c.payload === undefined) {
    expect(emit).toHaveBeenCalledWith(c.event)
  } else {
    expect(emit).toHaveBeenCalledWith(c.event, c.payload)
    const eventDef = contract.events!.find((e) => e.name === c.event)!
    expect(eventDef.payload!.safeParse(c.payload).success, '载荷要符合契约').toBe(true)
  }
}

const caseTitle = (c: PayloadCase) => `${c.block}${c.variant ? `（${c.variant}）` : ''}：「${String(c.target.name)}」→ ${c.event}`

describe('完整性：列入的楼层，契约里的每个事件都有点击用例', () => {
  for (const name of COVERED_BLOCKS) {
    const contract = contracts.find((c) => c.name === name)!
    it(`${name} 是真实存在的楼层契约，且声明了事件`, () => {
      expect(contract, `${name} 没有对应的契约`).toBeTruthy()
      expect(contract.events?.length ?? 0).toBeGreaterThan(0)
    })
    for (const ev of contract?.events ?? []) {
      it(`${name}.${ev.name} 有用例`, () => expect(CASES.some((c) => c.block === name && c.event === ev.name)).toBe(true))
    }
  }

  it('每条用例的事件都在契约里声明过，有无载荷与契约一致（写错事件名或漏写载荷会在这里报出）', () => {
    const wrong = CASES.filter((c) => {
      const eventDef = contractOf(c.block).events?.find((e) => e.name === c.event)
      return !eventDef || (eventDef.payload === undefined) !== (c.payload === undefined)
    }).map(caseTitle)
    expect(wrong).toEqual([])
  })
})

describe('真实点击 → 事件与载荷', () => {
  for (const c of CASES) {
    it(`点击 ${caseTitle(c)}`, async () => {
      const { contract, emit, target } = await renderCase(c)
      if(c.activationKey){target.element().focus();await userEvent.keyboard(c.activationKey)}else await target.click()
      expectEmitted(c, contract, emit)
    })
  }
})

describe('键盘触发：聚焦目标后按 Enter（checkbox 按空格）→ 同样的事件与载荷', () => {
  for (const c of CASES) {
    const key = c.activationKey ?? (c.target.role === 'checkbox' ? ' ' : '{Enter}')
    it(`${c.target.role === 'checkbox' ? '空格' : 'Enter'} ${caseTitle(c)}`, async () => {
      const { contract, emit, target } = await renderCase(c)
      const el = target.element() as HTMLElement
      el.focus()
      expect(document.activeElement, '目标要能获得焦点（不能是不可聚焦的 span）').toBe(el)
      await userEvent.keyboard(key)
      expectEmitted(c, contract, emit)
    })
  }
})

// 接手 T7：CouponList（领券后按钮变「去使用」，claim 载荷带点击之后完整的 claimedIds）。放在文件末尾、由 CASES 末尾 concat 进去，
// 不挪动上面各条与各 describe 的行号（各 rules.md 按行号引用）。
function couponListCases(): PayloadCase[] {
  return [
    // 变体 member：一张会员券 member-8，按钮「立即膨胀」，使用范围「限指定商品可用」；没有已领的券
    { block: 'CouponList', variant: 'member', target: { role: 'button', name: '立即膨胀' }, event: 'claim', payload: { couponId: 'member-8', claimedIds: ['member-8'] } },
    { block: 'CouponList', variant: 'member', target: { role: 'button', name: '限指定商品可用' }, event: 'scopePress', payload: { couponId: 'member-8' } },
  ]
}

// 接手 T8 先做的 T7 遗留小项（评审 Minor 1、2），同样放在文件末尾、不挪动上面的行号：
// - CartHeader 变体 computed：只勾 c1（8.90 × 2 = 17.80），门槛 39 → 差 39.00 − 17.80 = 21.20 元，「去凑单」载荷 neededAmount 21.2
// - CouponList 变体 available：available-6 没写 button（默认「去使用」）→ 点「去使用」发 use，载荷 { couponId }
function t8FollowupCases(): PayloadCase[] {
  return [
    { block: 'CartHeader', variant: 'computed', target: { role: 'button', name: '去凑单' }, event: 'addMorePress', payload: { neededAmount: 21.2 } },
    { block: 'CouponList', variant: 'available', target: { role: 'button', name: '去使用' }, event: 'use', payload: { couponId: 'available-6' } },
    // 已领的 member-8（claimedIds 含它）按钮变「去使用」，再点发 use 而不是 claim
    { block: 'CouponList', variant: 'member', props: { claimedIds: ['member-8'] }, target: { role: 'button', name: '去使用' }, event: 'use', payload: { couponId: 'member-8' } },
  ]
}

// 接手 T12：提单页按帧 25720:188895 新建的三个楼层，同样放在文件末尾、不挪动上面的行号
// - PageNotice 变体 default＝帧实例 25720:188906（白色、可关闭）；with-action＝ui NoticeBar green-card 类型带按钮「去续费」
// - CheckoutMemberCard 变体 default：已勾选，点一下 → checkChange { checked: false }
// - CheckoutPriceDetail 变体 default：余额开关已打开，点一下 → balanceChange { checked: false }
function t12Cases(): PayloadCase[] {
  return [
    { block: 'PageNotice', target: { role: 'button', name: '关闭通知' }, event: 'closePress' },
    { block: 'PageNotice', variant: 'with-action', target: { role: 'button', name: '去续费' }, event: 'actionPress' },
    { block: 'CheckoutMemberCard', target: { role: 'checkbox', name: '勾选续费绿卡会员' }, event: 'checkChange', payload: { checked: false } },
    { block: 'CheckoutPriceDetail', target: { role: 'switch', name: '用通用余额抵扣' }, event: 'balanceChange', payload: { checked: false } },
  ]
}

// 接手 T13：订单详情页按帧 25708:175995 新建的楼层与 PageNotice 新变体，同样放在文件末尾、不挪动上面的行号
// - OrderStatusHeader 变体 default＝状态行 25708:175997（「配送中」「详细信息」）
// - OrderRiderPanel 变体 default＝小哥面板帧实例 25708:176004（丁小咚，在线联系带角标 2）
// - OrderRewardEntry 变体 default＝鱼塘 25708:176008；AdSlot 变体 default＝广告位 25708:176020（整卡一个按钮，按无障碍名称找）
// - PageNotice 变体 white-neutral-close-first＝通知条 25708:176002（关闭在左、按钮「去开启」在右）
function t13Cases(): PayloadCase[] {
  return [
    { block: 'OrderStatusHeader', target: { role: 'button', name: /详细信息/ }, event: 'detailPress' },
    { block: 'OrderRiderPanel', target: { role: 'button', name: /在线联系/ }, event: 'chatPress' },
    { block: 'OrderRiderPanel', target: { role: 'button', name: /拨打电话/ }, event: 'callPress' },
    { block: 'OrderRewardEntry', target: { role: 'button', name: /叮咚鱼塘奖励/ }, event: 'press' },
    { block: 'AdSlot', target: { role: 'button', name: '广告' }, event: 'press' },
    { block: 'PageNotice', variant: 'white-neutral-close-first', target: { role: 'button', name: '去开启' }, event: 'actionPress' },
    { block: 'PageNotice', variant: 'white-neutral-close-first', target: { role: 'button', name: '关闭通知' }, event: 'closePress' },
  ]
}

// 整体评审 Minor-5：接手期间改过的 HomeHeader（T8 重做）、SoulRecipe 与 QualityTraceability（整修 A）、Faq（T2）补点击 → 事件载荷，
// 同样放在文件末尾、不挪动上面的行号。变体都是 default：HomeHeader 地址「张建创业工坊 唐镇站」、热词「有机鸡蛋」；SoulRecipe 一张菜谱「白萝卜排骨养生汤」
function reviewFixCases(): PayloadCase[] {
  return [
    { block: 'HomeHeader', target: { role: 'button', name: /张建创业工坊/ }, event: 'addressPress' },
    { block: 'HomeHeader', target: { role: 'button', name: '消息' }, event: 'messagePress' },
    { block: 'HomeHeader', target: { role: 'button', name: '扫码' }, event: 'scan' },
    { block: 'HomeHeader', target: { role: 'button', name: 'AI助手' }, event: 'aiPress' },
    { block: 'HomeHeader', target: { role: 'button', name: '搜索' }, event: 'search', payload: { keyword: '有机鸡蛋' } },
    { block: 'HomeHeader', variant: 'scrolled', target: { role: 'button', name: '去看看' }, event: 'promptPress' },
    { block: 'HomeHeader', variant: 'with-tabs', target: { role: 'tab', name: '新品' }, event: 'channelChange', payload: { key: 'newArrivals', page: 'home-new-arrivals' } },
    { block: 'SoulRecipe', target: { role: 'button', name: /白萝卜排骨养生汤/ }, event: 'recipePress', payload: { title: '白萝卜排骨养生汤', index: 0 } },
    { block: 'QualityTraceability', target: { role: 'button', name: /叮咚品控/ }, event: 'press' },
    { block: 'Faq', target: { role: 'button', name: /常见问题/ }, event: 'press' },
  ]
}

/** 新购物车事件用独立、最小业务数据核对，避免与设计展示用的同名商品互相干扰。 */
function cartUpdateCases(): PayloadCase[] {
 const image='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="75" height="75"/>'
 const navigation={address:'测试配送地址',couponCount:3}
 const header=(event:string,name:string,extra:Record<string,unknown>={}):PayloadCase=>({block:'CartHeader',props:{navigation,showShippingNotice:false,...extra},target:{role:'button',name},event})
 const gift={id:'test-gift',title:'小锤',image,quantity:1,available:true,eligible:true}
 const expired={id:'test-expired',title:'失效商品',image,price:'8.9',reason:'已售罄'}
 const replacement={id:'test-replace',title:'待替换商品',image,price:'8.9',quantity:1,checked:false,available:false,replacement:{image,title:'替换商品',price:'6.9'}}
 return [
  header('cartTabPress','购物车'),header('frequentPress','我常买'),header('couponPress','优惠券(3)'),header('managePress','管理'),
  header('guidePress','操作提示',{navigation:{...navigation,guideText:'操作提示'}}),
  header('benefitPress','去看看',{benefit:{variant:'guest',savings:'10.26'}}),
  header('benefitClose','关闭开卡提示',{benefit:{variant:'guest',savings:'10.26'}}),
  {block:'CartHeader',props:{navigation:{...navigation,menuVisible:true}},target:{role:'menuitem',name:'分享'},event:'menuSelect',payload:{key:'share'}},
  {block:'CartHeader',props:{navigation:{...navigation,menuVisible:true}},target:{role:'menuitem',name:'分享'},activationKey:'{Escape}',event:'menuClose'},
  {block:'CartItemGroup',props:{items:[],emptyState:{image,message:'空购物车',actionLabel:'去逛逛'}},target:{role:'button',name:'去逛逛'},event:'emptyActionPress'},
  {block:'CartItemGroup',props:{items:[],activity:{kind:'reduction',qualification:'unqualified',description:'还差10元',actionText:'去凑单'}},target:{role:'button',name:'去凑单'},event:'activityPress',payload:{kind:'reduction'}},
  {block:'CartItemGroup',props:{items:[],gifts:[gift]},target:{role:'checkbox',name:'选择赠品小锤'},event:'giftCheck',payload:{id:'test-gift',checked:true}},
  {block:'CartItemGroup',props:{items:[],expiredItems:[expired],expiredDisplay:'recommendations',hasMoreExpired:true},target:{role:'button',name:'查看全部'},event:'expiredExpand',payload:{expanded:true}},
  {block:'CartItemGroup',props:{items:[],expiredItems:[{...expired,recommendations:[{image,price:'1'}]}],expiredDisplay:'recommendations'},target:{role:'button',name:'关闭相似推荐'},event:'expiredRecommendationsClose',payload:{id:'test-expired'}},
  {block:'CartItemGroup',props:{items:[],expiredItems:[{...expired,recommendations:[{image,price:'1'}]}],expiredDisplay:'recommendations'},target:{role:'button',name:'更多相似'},event:'expiredSimilarPress',payload:{id:'test-expired'}},
  {block:'CartItemGroup',props:{items:[replacement]},target:{role:'button',name:'一键替换'},event:'replacementPress',payload:{id:'test-replace'}},
  {block:'CartItemGroup',props:{items:[replacement]},target:{role:'button',name:'关闭相似替换商品'},event:'replacementClose',payload:{id:'test-replace'}},
  {block:'CartSettleBar',props:{floatingActions:true},target:{role:'button',name:'用户反馈'},event:'feedbackPress'},
  {block:'CartSettleBar',props:{floatingActions:true},target:{role:'button',name:'关闭用户反馈入口'},event:'feedbackClose'},
  {block:'CartSettleBar',props:{giftBar:{mode:'paid',options:[]}},target:{role:'button',name:'关闭赠品购买提示'},event:'giftBarClose'},
  {block:'CartSettleBar',props:{giftBar:{options:[{key:'scallion',label:'小葱'}]}},target:{role:'button',name:'小葱'},event:'giftOptionSelect',payload:{key:'scallion'}},
  {block:'CartSettleBar',props:{assistant:{lead:'还差',quantity:'10',tail:'元',benefit:''}},target:{role:'button',name:'去凑单'},event:'assistantPress'},
 ]
}

/** 优惠券列表新增事件（recommendedSelect / select / scopeChange）的真实点击与载荷核对。 */
function couponUpdateCases(): PayloadCase[] {
  const availableFirst = variantList('CouponList', 'available', 'coupons')[0] as Record<string, unknown>
  return [
    {
      block: 'CouponList',
      variant: 'available',
      props: { scene: 'checkout', grouped: true, recommendedIds: ['available-6'], selectedIds: [] },
      target: { role: 'button', name: '使用最大优惠' },
      event: 'recommendedSelect',
      payload: { selectedIds: ['available-6'], discount: '-¥0.00', payable: undefined, summary: '已选1张优惠券，共抵扣¥0.00' },
    },
    {
      block: 'CouponList',
      variant: 'available',
      props: { scene: 'checkout', selectedIds: [] },
      target: { role: 'checkbox', name: '选择优惠券名称' },
      event: 'select',
      payload: { couponId: 'available-6', checked: true, selectedIds: ['available-6'], discount: '-¥0.00', payable: undefined, summary: '已选1张优惠券，共抵扣¥0.00' },
    },
    {
      block: 'CouponList',
      variant: 'available',
      props: { coupons: [{ ...availableFirst, scopeDetails: '限指定商品详情' }] },
      target: { role: 'button', name: '限指定商品可用' },
      event: 'scopeChange',
      payload: { couponId: 'available-6', expanded: true, expandedScopeIds: ['available-6'] },
    },
    {
      block: 'CheckoutPriceDetail',
      target: { role: 'button', name: /^优惠券/ },
      event: 'couponPress',
    },
  ]
}
