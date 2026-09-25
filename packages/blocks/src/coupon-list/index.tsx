import { CouponCard } from '@ddmc-ds/biz'
import type { Demo } from '@ddmc-ds/ui'
import { defineBlock, demoBlockContext } from '../define.js'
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

export const demos: Demo[] = [
  {
    name: 'member',
    label: '会员专享品牌券',
    render: () =>
      couponListBlock.render(
        {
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
        demoBlockContext('coupon-list-demo-member'),
      ),
  },
  {
    name: 'available',
    label: '可用优惠券',
    render: () =>
      couponListBlock.render(
        {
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
        demoBlockContext('coupon-list-demo-available'),
      ),
  },
]
