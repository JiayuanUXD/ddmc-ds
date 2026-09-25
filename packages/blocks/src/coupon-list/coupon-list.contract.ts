// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/优惠券列表区/index.tsx`。
//
// 优惠券项 schema 直接复用 @ddmc-ds/biz 的 CouponCard 契约字段定义（同一个 zod 实例，
// final-fix-C C2）：CouponCard 每个字段有什么取值范围、什么中文说明，只在
// coupon-card.contract.ts 里维护一份；这里以前手工抄了一份"同名同形"的拷贝，字段名和类型没错，
// 但 label/description 文案各自维护，已经悄悄漂出几处不一致（如 "type""memberBadge" 的说明）。
// 用对象解构 + 剩余属性把 CouponCard 的字段整体接过来，比逐个 `.pick()` 更彻底：以后 CouponCard
// 新增字段会自动出现在这里，不需要记得同步维护一份清单。
// 排除的三个字段：onButtonPress/onScopePress 是 CouponCard 单卡片的事件回调，列表场景改由楼层
// 自己的 claim/scopePress 事件表达（见 index.tsx 的 render）；className 是单卡片的类名，列表项
// 不需要单独设置。额外加一个列表专属的 id（事件载荷用它标识具体是哪一张券）。
import { z } from 'zod'
import { couponCardContract } from '@ddmc-ds/biz/contracts'
import type { BlockDef } from '../define.js'

const { onButtonPress, onScopePress, className, ...couponItemFields } = couponCardContract.props.shape

const couponItemSchema = z.object({
  id: z.string().meta({ label: '优惠券 id', description: '事件载荷 { couponId } 使用此值，页面内建议保持唯一' }),
  ...couponItemFields,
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
