// 节点安全的定义数据（不含 render）。参考设计稿「优惠券列表区」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144209）。
//
// 优惠券项 schema 直接复用 @ddmc-ds/biz 的 CouponCard 契约字段定义（同一个 zod 实例，
// final-fix-C C2）：CouponCard 每个字段有什么取值范围、什么中文说明，只在
// coupon-card.contract.ts 里维护一份；这里以前手工抄了一份"同名同形"的拷贝，字段名和类型没错，
// 但 label/description 文案各自维护，已经悄悄漂出几处不一致（如 "type""memberBadge" 的说明）。
// 直接 spread CouponCard 的 props.shape 把字段整体接过来，比逐个 `.pick()` 更彻底：以后 CouponCard
// 新增字段会自动出现在这里，不需要记得同步维护一份清单。
// 契约 v2 之后 CouponCard 的两个事件回调（onButtonPress/onScopePress）与 className 已经不在
// `props` 里了（回调移到 callbacks、className 只留在组件 TypeScript props），`couponCardContract
// .props.shape` 天然就是"列表项需要的字段"，不再需要像 v1 那样手工排除这三个键。列表场景的
// 领取/查看范围改由楼层自己的 claim/scopePress 事件表达（见 index.tsx 的 render）。额外加一个
// 列表专属的 id（事件载荷用它标识具体是哪一张券）。
import { z } from 'zod'
import { couponCardContract } from '@ddmc-ds/biz/contracts'
import { blockDef } from '../define.js'

const couponItemSchema = z.object({
  id: z.string().meta({ label: '优惠券 id', description: '事件载荷 { couponId } 使用此值，页面内建议保持唯一' }),
  ...couponCardContract.props.shape,
})

export const couponListProps = z.object({
  title: z.string().meta({ label: '标题', description: '如"会员专享品牌券""可用优惠券（4张）"' }),
  coupons: z.array(couponItemSchema).meta({ label: '优惠券列表' }),
  // 接手 T7（商详「领取成功」只弹 toast）：已领的券 id；在其中的券按钮显示为「去使用」（CouponCard 已有的 button: 'use'）
  claimedIds: z
    .array(z.string())
    .optional()
    .meta({ label: '已领取的优惠券 id', description: '通常绑定页面变量，claim 的 claimedIds 写回它；在其中的券按钮显示为「去使用」' }),
})

const couponIdPayload = z.object({ couponId: z.string().meta({ label: '优惠券 id' }) })
const claimPayload = z.object({
  couponId: z.string().meta({ label: '优惠券 id' }),
  claimedIds: z.array(z.string()).meta({ label: '点击之后全部已领取的优惠券 id（含这一张）' }),
})

export const couponListDef = blockDef({
  name: 'CouponList',
  label: '优惠券列表区',
  version: '1.0.0',
  status: 'draft',
  summary: '优惠面板中展示一组可领取/可使用的优惠券（会员专享券、可用优惠券等）',
  source: 'packages/blocks/src/coupon-list',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:144209' },
  props: couponListProps,
  slots: ['content'],
  events: [
    { name: 'claim', label: '领取优惠券', description: '按钮为「立即领取」「立即膨胀」时发出；couponId 为该券的 id', payload: claimPayload },
    // 接手 T8（T7 评审 Minor 2：「去使用」仍发 claim、点了没反应）：按钮处于「去使用」（没写 button、button: 'use' 或已领取）时发出
    { name: 'use', label: '去使用优惠券', description: '按钮为「去使用」时发出（含领取之后变成「去使用」的券）；couponId 为该券的 id', payload: couponIdPayload },
    { name: 'scopePress', label: '查看使用范围', description: 'couponId 为该券的 id', payload: couponIdPayload },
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
})
