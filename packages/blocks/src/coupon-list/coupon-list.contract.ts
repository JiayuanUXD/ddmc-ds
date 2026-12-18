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
  selectionGroup: z.string().optional().meta({ label: '互斥选择分组', description: '同组普通券最多一张、叠加券最多一张；提单未传时按商品、配送、包装分组' }),
  saving: z.number().nonnegative().optional().meta({ label: '本单抵扣金额', description: '由业务提供，不从券面额推断；提单仅商品券累计金额，配送与包装不显示金额' }),
  id: z.string().meta({ label: '优惠券 id', description: '事件载荷 { couponId } 使用此值，页面内建议保持唯一' }),
  ...couponCardContract.props.shape,
})

export const couponListProps = z.object({
  subtotalBeforeCoupons: z.number().nonnegative().optional().meta({ label: '用券前订单金额', description: '调用方提供，用于原型同步支付金额' }),
  scene: z.enum(['standard', 'checkout', 'details']).optional().meta({ label: '列表场景' }),
  recommendedIds: z.array(z.string()).optional().meta({ label: '业务推荐的最大优惠组合', description: '由调用方提供；楼层只比较选择集合，不推算优惠资格' }),
  grouped: z.boolean().optional().meta({ label: '选券按商品配送包装分组' }),
  selectedIds: z.array(z.string()).optional().meta({ label: '已选券ID' }),
  expandedScopeIds: z.array(z.string()).optional().meta({ label: '已展开使用范围的券ID（受控）' }),
  subtitle: z.string().optional().meta({ label: '列表说明' }),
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
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:144209' },
  props: couponListProps,
  slots: ['content'],
  events: [
    { name: 'recommendedSelect', label: '使用最大优惠组合', payload: z.object({ selectedIds: z.array(z.string()).meta({ label: '最大优惠组合券ID' }), summary: z.string().meta({ label: '选券摘要' }), discount: z.string().optional().meta({ label: '优惠券抵扣展示' }), payable: z.string().optional().meta({ label: '用券后金额' }) }) },
    { name: 'select', label: '选择优惠券', payload: z.object({ couponId: z.string().meta({ label: '优惠券 id' }), checked: z.boolean().meta({ label: '是否选中' }), selectedIds: z.array(z.string()).meta({ label: '选择后的券ID' }), summary: z.string().meta({ label: '选券摘要' }), discount: z.string().optional().meta({ label: '优惠券抵扣展示' }), payable: z.string().optional().meta({ label: '用券后金额' }) }) },
    { name: 'scopeChange', label: '使用范围展开变化', payload: z.object({ couponId: z.string().meta({ label: '优惠券 id' }), expanded: z.boolean().meta({ label: '是否展开' }), expandedScopeIds: z.array(z.string()).meta({ label: '展开后的券ID' }) }) },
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
    {
      // 空态：没有优惠券（`coupons` 允许为空数组）
      name: 'empty',
      label: '空券列表（空态）',
      props: { title: '可用优惠券（0张）', coupons: [] },
    },
    {
      // 多状态：真实数据 `coupon.availableCoupons` 的四张券，其中一张已领取（claimedIds 里的券按钮显示「去使用」）
      name: 'claimed',
      label: '已领取一张（按钮变「去使用」）',
      props: {
        title: '可用优惠券（4张）',
        coupons: [
          {
            id: 'available-1',
            type: 'member',
            amount: '8',
            threshold: '满 55 元使用',
            title: '正大品牌会员券',
            memberBadge: true,
            expiry: '有效期至 2026-08-31 23:59',
            note: '已膨胀',
            expanded: true,
            scope: '限指定商品可用',
          },
          {
            id: 'available-2',
            amount: '6',
            threshold: '满 109 元使用',
            title: '优惠券名称',
            remainingHint: '剩 3 天',
            expiry: '有效期至 2026-08-31 23:59',
            scope: '限指定商品可用',
          },
          {
            id: 'available-3',
            amount: '5',
            threshold: '满 109 元使用',
            title: '优惠券名称',
            expiry: '有效期至 2026-08-31 23:59',
            scope: '限指定商品可用',
          },
          {
            id: 'available-4',
            amount: '7',
            threshold: '满 109 元使用',
            title: '8元连续包月',
            expiry: '有效期至 2026-08-31 23:59',
            scope: '仅限连续包年抵扣首期会费使用',
            button: 'claim',
          },
        ],
        claimedIds: ['available-4'],
      },
    },
    {
      // 多状态：真实数据 `coupon.memberCoupons` 的两张会员券（都可膨胀）
      name: 'member-multi',
      label: '多张会员券',
      props: {
        title: '会员专享品牌券',
        coupons: [
          {
            id: 'member-1',
            type: 'member',
            amount: '8',
            threshold: '满 55 元使用',
            title: '正大品牌会员券',
            memberBadge: true,
            expiry: '有效期至 2026-08-31 23:59',
            button: 'expand',
            scope: '限指定商品可用',
          },
          {
            id: 'member-2',
            type: 'member',
            amount: '7',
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
  ],
})
