import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { couponListBlock } from './index.js'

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
  {
    // 空态：没有优惠券（`coupons` 允许为空数组）
    name: 'empty',
    label: '空券列表（空态）',
    render: () =>
      couponListBlock.render({ title: '可用优惠券（0张）', coupons: [] }, demoBlockContext('coupon-list-demo-empty')),
  },
  {
    // 多状态：真实数据 `coupon.availableCoupons` 的四张券，其中一张已领取（claimedIds 里的券按钮显示「去使用」）
    name: 'claimed',
    label: '已领取一张（按钮变「去使用」）',
    render: () =>
      couponListBlock.render(
        {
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
        demoBlockContext('coupon-list-demo-claimed'),
      ),
  },
  {
    // 多状态：真实数据 `coupon.memberCoupons` 的两张会员券（都可膨胀）
    name: 'member-multi',
    label: '多张会员券',
    render: () =>
      couponListBlock.render(
        {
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
        demoBlockContext('coupon-list-demo-member-multi'),
      ),
  },
]
