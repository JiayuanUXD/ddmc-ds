// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/优惠券列表区/index.tsx`。
// 字段与 @ddmc-ds/biz 的 CouponCard 契约保持同名同形（多一个 id，事件载荷用它标识具体是哪一张券）。
import { z } from 'zod'
import type { BlockDef } from '../define.js'

const TYPES = ['member', 'regular'] as const
const BUTTONS = ['use', 'claim', 'expand', 'none'] as const

const couponItemSchema = z.object({
  id: z.string().meta({ label: '优惠券 id', description: '事件载荷 { couponId } 使用此值，页面内建议保持唯一' }),
  type: z.enum(TYPES).optional().meta({ label: '类型', description: '透传给 CouponCard；member=会员券，regular=普通券，默认 regular' }),
  amount: z.string().meta({ label: '面额', description: '面额数字，不要自己带 ¥' }),
  threshold: z.string().meta({ label: '使用门槛', description: '如"满 55 元使用"' }),
  title: z.string().meta({ label: '标题' }),
  memberBadge: z.boolean().optional().meta({ label: '绿卡角标', description: '仅会员券使用，默认 false' }),
  remainingHint: z.string().optional().meta({ label: '剩余提示', description: '如"剩 3 天"' }),
  expiry: z.string().meta({ label: '有效期', description: '如"有效期至 2026-08-31 23:59"' }),
  note: z.string().optional().meta({ label: '说明', description: '会员券专属说明文字，如"已膨胀"' }),
  scope: z.string().optional().meta({ label: '使用范围' }),
  button: z.enum(BUTTONS).optional().meta({
    label: '按钮',
    description: 'use=去使用，claim=立即领取，expand=立即膨胀，none=无按钮；默认 use',
  }),
  expanded: z.boolean().optional().meta({ label: '已膨胀', description: '仅会员券使用，默认 false' }),
})

export const couponListProps = z.object({
  title: z.string().meta({ label: '标题', description: '如"会员专享品牌券""可用优惠券（4张）"' }),
  coupons: z.array(couponItemSchema).meta({ label: '优惠券列表' }),
})

export const couponListDef = {
  name: 'CouponList',
  label: '优惠券列表区',
  version: '1.0.0',
  status: 'stable',
  summary: '优惠面板中展示一组可领取/可使用的优惠券（会员专享券、可用优惠券等）',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:144209' },
  props: couponListProps,
  slots: ['content'],
  events: [
    { name: 'claim', label: '领取/使用优惠券' },
    { name: 'scopePress', label: '查看使用范围' },
  ],
  variants: [
    {
      name: 'member',
      label: '会员专享品牌券',
      props: {
        title: '会员专享品牌券',
        coupons: [
          {
            id: 'member-8',
            type: 'member',
            amount: '8',
            threshold: '满 55 元使用',
            title: '正大品牌会员券',
            memberBadge: true,
            expiry: '有效期至 2026-08-31 23:59',
            button: 'expand',
            scope: '限指定商品可用',
          },
        ],
      },
    },
    {
      name: 'available',
      label: '可用优惠券',
      props: {
        title: '可用优惠券（4张）',
        coupons: [
          {
            id: 'available-6',
            amount: '6',
            threshold: '满 109 元使用',
            title: '优惠券名称',
            remainingHint: '剩 3 天',
            expiry: '有效期至 2026-08-31 23:59',
            scope: '限指定商品可用',
          },
        ],
      },
    },
  ],
} satisfies Omit<BlockDef<typeof couponListProps.shape>, 'render'>
