import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'

const TYPES = ['member', 'regular'] as const
const BUTTONS = ['use', 'claim', 'expand', 'none'] as const

export const couponCardContract = defineContract({
  name: 'CouponCard',
  label: '优惠券卡片',
  layer: 'biz',
  version: '1.0.0',
  status: 'stable',
  summary: '优惠面板、优惠券列表等展示一张可领取/可使用的优惠券',
  props: z.object({
    type: z.enum(TYPES).optional().meta({
      label: '类型',
      description: 'member=会员券（金色系），regular=普通券（红色系）；默认 regular',
    }),
    amount: z.string().meta({ label: '面额', description: '面额数字，如 "8"；不要自己带 ¥，组件已渲染' }),
    threshold: z.string().meta({ label: '使用门槛', description: '如 "满 55 元使用"' }),
    title: z.string().meta({ label: '标题' }),
    memberBadge: z.boolean().optional().meta({
      label: '绿卡角标',
      description: '标题前的绿卡角标，仅会员券使用；默认 false',
    }),
    remainingHint: z.string().optional().meta({ label: '剩余提示', description: '有效期前的红色临期提示，如 "剩 3 天"' }),
    expiry: z.string().meta({ label: '有效期', description: '如 "有效期至 2026-08-31 23:59"' }),
    note: z.string().optional().meta({ label: '说明', description: '会员券专属的金色说明文字，如 "已膨胀"' }),
    scope: z.string().optional().meta({ label: '使用范围', description: '底部说明文字，传入时可点击并触发 onScopePress' }),
    button: z.enum(BUTTONS).optional().meta({
      label: '按钮',
      description: 'use=去使用，claim=立即领取，expand=立即膨胀，none=无按钮；默认 use',
    }),
    expanded: z.boolean().optional().meta({
      label: '已膨胀',
      description: '左上角"已膨胀"印章，仅会员券使用；默认 false',
    }),
    onButtonPress: z.custom<() => void>().optional().meta({ label: '点击按钮回调' }),
    onScopePress: z.custom<() => void>().optional().meta({ label: '点击使用范围回调' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    {
      name: 'regular-use',
      label: '普通券·去使用',
      props: { amount: '8', threshold: '满 55 元使用', title: '正大品牌优惠券', expiry: '有效期至 2026-08-31 23:59', scope: '限指定商品可用' },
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
        button: 'expand',
      },
    },
  ],
  events: [
    { name: 'buttonPress', label: '点击按钮' },
    { name: 'scopePress', label: '点击使用范围' },
  ],
})
