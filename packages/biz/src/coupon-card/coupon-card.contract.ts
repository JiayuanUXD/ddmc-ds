import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { couponCardMeta } from './coupon-card.meta.js'

import { couponExamples } from './coupon-card.examples.js'

const TYPES = ['member', 'regular'] as const
const BUTTONS = ['use', 'claim', 'expand', 'none'] as const

export const couponCardContract = defineContract({
  ...couponCardMeta,
  label: '优惠券卡片',
  layer: 'biz',
  status: 'draft',
  summary: '优惠面板、优惠券列表等展示一张可领取/可使用的优惠券',
  source: 'packages/biz/src/coupon-card',
  props: z.object({
    kind: z.enum(['reduction', 'discount', 'gift', 'delivery', 'exchange', 'packaging', 'hidden']).optional().meta({ label: '券型', description: '满减、折扣、赠品、配送、兑换、包装或隐藏面额' }),
    scene: z.enum(['standard', 'popup', 'checkout', 'gather']).optional().meta({ label: '场景', description: '通用券、首页弹窗紧凑券或提单选券' }),
    status: z.enum(['available', 'used', 'expired', 'voided']).optional().meta({ label: '状态' }),
    textSize: z.enum(['default', 'large']).optional().meta({ label: '字号' }),
    scopeDetails: z.string().optional().meta({ label: '详细使用范围' }),
    scopeExpanded: z.boolean().optional().meta({ label: '范围展开（受控）' }),
    defaultScopeExpanded: z.boolean().optional().meta({ label: '范围默认展开' }),
    stackable: z.boolean().optional().meta({ label: '可叠加' }),
    count: z.number().int().positive().optional().meta({ label: '同类券张数' }),
    selected: z.boolean().optional().meta({ label: '已选中（提单）' }),
    unavailableReason: z.string().optional().meta({ label: '不可用原因' }),
    bestOffer: z.boolean().optional().meta({ label: '本单最优（提单）' }),
    shippingOnly: z.boolean().optional().meta({ label: '仅限免减运费（提单）' }),
    type: z.enum(TYPES).optional().meta({
      label: '类型',
      description: 'member=会员券（金色系），regular=普通券（红色系）；默认 regular',
    }),
    amount: z.string().meta({ label: '面额', description: '面额数字，如 "8"；不要自己带 ¥，组件已渲染' }),
    threshold: z.string().meta({ label: '使用门槛', description: '如 "满 55 元使用"' }),
    title: z.string().meta({ label: '标题', description: '长标题自然换行，不限制行数' }),
    memberBadge: z.boolean().optional().meta({
      label: '绿卡角标',
      description: '标题前的绿卡角标，仅会员券使用；默认 false',
    }),
    remainingHint: z.string().optional().meta({ label: '剩余提示', description: '有效期前的红色临期提示，如 "剩 3 天"' }),
    expiry: z.string().meta({ label: '有效期', description: '如 "有效期至 2026-08-31 23:59"' }),
    paymentLabel: z.string().optional().meta({ label: '支付代金券标签', description: '如支付宝代金券，复用蓝色 Tag 展示' }),
    note: z.string().optional().meta({ label: '说明', description: '会员券专属的金色说明文字，如 "已膨胀"' }),
    scope: z.string().optional().meta({ label: '使用范围', description: '底部说明文字，传入时可点击并触发 onScopePress' }),
    button: z.enum(BUTTONS).optional().meta({
      label: '按钮',
      description: 'use=去使用，claim=立即领取，expand=上方立即膨胀、下方去使用，none=无按钮；默认 use',
    }),
    expanded: z.boolean().optional().meta({
      label: '已膨胀',
      description: '左上角"已膨胀"印章，仅会员券使用；默认 false',
    }),
  }),
  callbacks: [
    { name: 'onScopeChange', label: '范围展开变化', payload: z.object({ expanded: z.boolean().meta({ label: '是否展开' }) }) },
    { name: 'onSelect', label: '选择优惠券', payload: z.object({ checked: z.boolean().meta({ label: '是否选中' }) }) },
    { name: 'onButtonPress', label: '点击主操作回调' },
    { name: 'onUsePress', label: '待膨胀券直接使用' },
    { name: 'onScopePress', label: '点击使用范围回调' },
  ],
  variants: [
    {
      name: 'regular-use',
      label: '普通券·去使用',
      props: { amount: '8', threshold: '满 55 元使用', title: '正大品牌优惠券', expiry: '有效期至 2026-08-31 23:59', scope: '限指定商品可用', scopeDetails: '限指定商品可用；具体适用商品以结算页为准。' },
    },
    {
      name: 'regular-claim',
      label: '普通券·待领取',
      props: { amount: '8', threshold: '满 55 元使用', title: '正大品牌优惠券', expiry: '有效期至 2026-08-31 23:59', button: 'claim' },
    },
    {
      name: 'member-use',
      label: '会员券·去使用',
      props: {
        type: 'member',
        amount: '8',
        threshold: '满 55 元使用',
        title: '正大品牌会员券',
        memberBadge: true,
        expiry: '有效期至 2026-08-31 23:59',
        scope: '限指定商品可用',
        scopeDetails: '限指定商品可用；有效期、门槛和适用商品以券面及结算页提示为准。',
      },
    },
    {
      name: 'member-expanded',
      label: '会员券·已膨胀',
      props: {
        type: 'member',
        amount: '8',
        threshold: '满 55 元使用',
        title: '正大品牌会员券',
        memberBadge: true,
        note: '已膨胀',
        expanded: true,
        expiry: '有效期至 2026-08-31 23:59',
        button: 'use',
        scope: '限指定商品可用',
        scopeDetails: '限指定商品可用；有效期、门槛和适用商品以券面及结算页提示为准。',
      },
    },
    ...couponExamples,
  ],
})
