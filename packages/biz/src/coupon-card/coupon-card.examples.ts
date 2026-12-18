import type { CouponCardProps } from './coupon-card.types.js'
const base = { amount: '7', threshold: '满 109 元使用', title: '这是优惠券名称', expiry: '有效期至 2026-12-31 23:59', scope: '全场通用', scopeDetails: '全场通用；不可与同类优惠券同时使用，具体适用商品以结算页为准。' }
export const couponExamples: { name: string; label: string; props: CouponCardProps & Record<string, unknown> }[] = [
  { name: 'discount', label: '折扣券', props: { ...base, kind: 'discount', amount: '8.8', threshold: '满 999 元使用' } },
  ...(['gift', 'delivery', 'exchange', 'packaging', 'hidden'] as const).map((kind, i) => ({ name: kind, label: ['赠品券', '配送券', '兑换券', '包装券', '隐藏面额'][i]!, props: { ...base, kind, threshold: kind === 'delivery' ? '仅限减免运费' : kind === 'packaging' ? '仅限减免包装费' : '满 0 元使用' } })),
  { name: 'stackable', label: '可叠加·常规粉', props: { ...base, stackable: true } },
  { name: 'multiple', label: '多张券·常规粉', props: { ...base, count: 6 } },
  { name: 'member-stackable', label: '可叠加·会员金', props: { ...base, type: 'member', memberBadge: true, stackable: true } },
  { name: 'member-multiple', label: '多张券·会员金', props: { ...base, type: 'member', memberBadge: true, count: 6 } },
  { name: 'scope-expanded', label: '使用范围展开', props: { ...base, count: 6, defaultScopeExpanded: true } },
  { name: 'large-text', label: '大字版', props: { ...base, textSize: 'large', count: 6 } },
  { name: 'member-expand', label: '会员券·待膨胀', props: { ...base, type: 'member', button: 'expand', memberBadge: true, amount: '10' } },
  ...(['used', 'expired', 'voided'] as const).map((status, i) => ({ name: status, label: ['已使用', '已失效', '已作废'][i]!, props: { ...base, status } })),
  { name: 'display-only', label: '纯展示·无按钮', props: { ...base, button: 'none', scopeDetails: undefined } },
  { name: 'long-content', label: '长标题与三位金额', props: { ...base, amount: '100', title: '指定品牌精选商品专享优惠券及使用范围说明', threshold: '满 999 元使用' } },
  { name: 'amount-fit-medium', label: '金额·宽度不足尝试32', props: { ...base, amount: '10000' } },
  { name: 'amount-fit-small', label: '金额·宽度不足尝试28', props: { ...base, amount: '88888' } },
  { name: 'popup-regular', label: '首页弹窗·普通券', props: { ...base, scene: 'popup', title: '早安惊喜福利' } },
  { name: 'popup-member', label: '首页弹窗·会员券', props: { ...base, scene: 'popup', type: 'member', memberBadge: true, amount: '10', title: '早安惊喜福利' } },
  { name: 'checkout', label: '提单·选券', props: { ...base, scene: 'checkout', expiry: '有效期至 2026-12-31 23:59', kind: 'discount', amount: '7.5', threshold: '满100元使用', title: '优惠券名称描述', bestOffer: true, paymentLabel: '支付宝代金券', selected: true } },
  { name: 'checkout-unavailable', label: '提单·时段不可用', props: { ...base, scene: 'checkout', expiry: '有效期至 2026-12-31 23:59', kind: 'discount', amount: '7.5', title: '优惠券名称描述', unavailableReason: '此券仅限指定时段可用' } },
  { name: 'gather', label: '凑单页紧凑券', props: { scene: 'gather', amount: '2', threshold: '满 10 元使用', title: '夏日荔枝券–2元', remainingHint: '剩 3 天', expiry: '有效期至 2026-10-31 23:59，限周一至周五10:00–19:00、周六至周日10:00–22:00可用', button: 'none' } },
]
