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
]
