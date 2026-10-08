import { CouponCard } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { couponListDef } from './coupon-list.contract.js'

export const couponListBlock = defineBlock({
  ...couponListDef,
  render: (props, ctx) => {
    // final-fix D4：claim/use/scopePress 未绑定时不传对应回调——CouponCard 的按钮/使用范围行都是
    // OptionalPressable-based，回调缺席时自己会渲染成不可交互元素（P1-R11）。
    const claim = ctx.handler('claim')
    const use = ctx.handler('use')
    const scopePress = ctx.handler('scopePress')
    return (
      <div className="px-page-gutter pb-page-gutter">
        <p className="type-header-14 mb-6 text-primary">{props.title}</p>
        <div className="flex flex-col gap-9">
          {props.coupons.map((coupon) => {
            const { id, ...cardProps } = coupon
            const claimedIds = props.claimedIds ?? []
            const claimed = claimedIds.includes(id)
            // 接手 T8（T7 评审 Minor 2）：按钮实际显示「去使用」（CouponCard 默认 button 就是 use，或已领取）时发 use，否则发 claim
            const isUse = claimed || (cardProps.button ?? 'use') === 'use'
            const onButtonPress = isUse
              ? use && (() => use({ couponId: id }))
              : claim && (() => claim({ couponId: id, claimedIds: [...claimedIds, id] }))
            // onScopePress 总是传（未绑定时是 undefined）：CouponCard 内部只在 scope 有值时才渲染
            // 这一行（P1-R11 规则 a），这里不需要重复判断一遍 scope 是否存在。
            return (
              <CouponCard
                key={id}
                {...cardProps}
                // 接手 T7：已领的券按钮显示为「去使用」；claim 载荷带点击之后完整的 claimedIds
                {...(claimed ? { button: 'use' as const } : {})}
                onButtonPress={onButtonPress}
                onScopePress={scopePress && (() => scopePress({ couponId: id }))}
              />
            )
          })}
        </div>
      </div>
    )
  },
})
