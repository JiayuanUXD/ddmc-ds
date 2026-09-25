import { CouponCard } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { couponListDef } from './coupon-list.contract.js'

export const couponListBlock = defineBlock({
  ...couponListDef,
  render: (props, ctx) => (
    <div className="px-page-gutter pb-page-gutter">
      <p className="type-header-14 mb-6 text-primary">{props.title}</p>
      <div className="flex flex-col gap-9">
        {props.coupons.map((coupon) => {
          const { id, ...cardProps } = coupon
          // onScopePress 总是传：CouponCard 内部只在 scope 有值时才渲染这一行（P1-R11 规则 a），
          // 这里不需要重复判断一遍 scope 是否存在。
          return (
            <CouponCard
              key={id}
              {...cardProps}
              onButtonPress={() => ctx.emit('claim', { couponId: id })}
              onScopePress={() => ctx.emit('scopePress', { couponId: id })}
            />
          )
        })}
      </div>
    </div>
  ),
})
