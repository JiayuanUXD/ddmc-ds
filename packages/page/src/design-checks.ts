// 页面级设计检查（优化清单 3.3 第一批）：校验器原来只查「能不能渲染」，这里查「设计上说不说得通」。
//
// 只有 `validatePage(..., { designChecks: true })` 才会跑，而且结果一律是警告（`W_DESIGN_*`），不挡渲染。
// 原因（设计负责人 2026-12-03 起草时核对过证据）：现有的 21 个页面配置里用的是设计稿的示例数据，
// 示例金额本身就对不上（`CartAmountDetail` 默认「优惠共减 6」≠「活动立减 1 + 优惠券 3」；`CheckoutPriceDetail`
// 的 Figma 示例行合计 47、小计写 17）。对它们开检查只会满屏报警，所以只对 agent 生成的页面开（见 generator.ts）。
//
// 第一批规则只有两类，都是「不需要先定页面类型」就能成立的：
// 1. 金额合计：`W_DESIGN_AMOUNT`——同一个楼层里互相有算术关系的金额字段，得加得平。
// 2. 页头、页脚、操作栏不重复：`W_DESIGN_DUPLICATE`——同一页（同一块面板）里同一个这类楼层只放一个。
//
// 没做的：「各类页面必须有的楼层」。它要先定页面类型（首页、列表页、详情页……）与每类必备楼层，是设计负责人
// 和页面负责人的决定，没有定之前不实现。也没做「任何楼层都不许重复」——购物车有 14 个商品分组、商详优惠券浮层
// 有 2 个优惠券列表，是正当用法。

/** 页头、页脚、操作栏：按楼层名的结尾判断。现有 21 个页面里 28 个这类楼层，没有一个在同一块面板里出现超过一次。 */
const SINGLETON_SUFFIX = /(Header|Footer|SettleBar|PayBar|ActionBar|TabBar|InputBar)$/

export function isSingletonBlock(blockType: string, props?: Record<string, unknown>): boolean {
  // 会场region=floors仅输出商品楼层，没有导航；固定导航仍按页头检查重复。
  if (blockType === 'FrenzyHeroHeader' && props?.region === 'floors') return false
  return SINGLETON_SUFFIX.test(blockType)
}

export interface DesignFinding {
  message: string
  hint?: string
}

/** 金额字符串转数字：认「¥」「￥」、负号、千分位逗号；认不出来返回 undefined（不是金额的字段就不检查，不猜）。 */
export function parseAmount(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value !== 'string') return undefined
  const text = value.replace(/[¥￥,\s]/g, '')
  if (!/^-?\d+(\.\d+)?$/.test(text)) return undefined
  return Number(text)
}

const same = (a: number, b: number) => Math.abs(a - b) < 0.005
const show = (n: number) => String(Math.round(n * 100) / 100)

const AMOUNT_HINT = '金额字段不传时楼层会用示例默认值，默认值本身互相对不上，要把相关金额字段一起传齐'

/** 购物车金额明细：小计 = 商品现价 − 优惠共减；优惠共减 = 活动立减 + 优惠券立减。 */
function cartAmountDetail(props: Record<string, unknown>): DesignFinding[] {
  const goods = parseAmount(props.goodsAmount)
  const discount = parseAmount(props.discountTotal)
  const subtotal = parseAmount(props.subtotal)
  const promo = parseAmount(props.promoDiscount)
  const coupon = parseAmount(props.couponDiscount)
  const out: DesignFinding[] = []
  if (goods !== undefined && discount !== undefined && subtotal !== undefined && !same(subtotal, goods - discount)) {
    out.push({
      message: `商品合计 ${show(subtotal)} 对不上：商品现价 ${show(goods)} − 优惠共减 ${show(discount)} = ${show(goods - discount)}`,
      hint: AMOUNT_HINT,
    })
  }
  if (discount !== undefined && promo !== undefined && coupon !== undefined && !same(discount, promo + coupon)) {
    out.push({
      message: `优惠共减 ${show(discount)} 对不上：活动立减 ${show(promo)} + 优惠券立减 ${show(coupon)} = ${show(promo + coupon)}`,
      hint: AMOUNT_HINT,
    })
  }
  return out
}

/** 提单价格明细：没有余额抵扣行时，各明细行金额相加 = 小计。有余额行时小计是抵扣之前还是之后没有约定，不检查。 */
function checkoutPriceDetail(props: Record<string, unknown>): DesignFinding[] {
  if (props.balance !== undefined) return []
  const rows = props.rows
  const sub = props.subtotal
  if (!Array.isArray(rows) || rows.length === 0 || typeof sub !== 'object' || sub === null) return []
  const amount = parseAmount((sub as { amount?: unknown }).amount)
  if (amount === undefined) return []
  let sum = 0
  for (const row of rows) {
    const value = parseAmount((row as { value?: unknown })?.value)
    if (value === undefined) return []
    sum += value
  }
  if (same(sum, amount)) return []
  return [{ message: `小计 ${show(amount)} 对不上：各明细行金额相加 = ${show(sum)}`, hint: '每一行的金额（负数表示优惠）加起来要等于小计；没有余额行时才检查' }]
}

const AMOUNT_RULES: Record<string, (props: Record<string, unknown>) => DesignFinding[]> = {
  CartAmountDetail: cartAmountDetail,
  CheckoutPriceDetail: checkoutPriceDetail,
}

/** 某个楼层通过契约校验后的 props（含默认值）有没有金额对不上。没有规则的楼层返回空。 */
export function amountFindings(blockType: string, props: Record<string, unknown>): DesignFinding[] {
  return AMOUNT_RULES[blockType]?.(props) ?? []
}
