import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { couponCenterListBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '未使用列表',
    render: () =>
      couponCenterListBlock.render(
        couponCenterListBlock.props.parse({
          activeTab: 'unused',
          items: [
            {
              id: 'c1',
              status: 'unused',
              faceType: 'amount',
              faceValue: '4',
              threshold: '满 55 元使用',
              title: '4元绿卡会员专享券',
              memberBadge: true,
              expiry: '今日 23:59 到期',
              urgent: true,
              expandHint: '最高可膨胀至 12 元',
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'expand',
            },
            {
              id: 'c2',
              status: 'unused',
              faceType: 'amount',
              faceValue: '12',
              threshold: '满 55 元使用',
              title: '膨胀后的券',
              count: 6,
              memberBadge: true,
              expiry: '有效期至 2023-03-13 23:59',
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'use',
              expanded: true,
            },
            {
              id: 'c3',
              status: 'unused',
              faceType: 'discount',
              faceValue: '8.8',
              faceUnit: '折',
              threshold: '满 999 元使用',
              title: '折扣券',
              memberBadge: true,
              expiry: '有效期至 2023-03-13 23:59',
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'use',
            },
            {
              id: 'c4',
              status: 'unused',
              faceType: 'text',
              faceValue: '兑换券',
              threshold: '满 0 元使用',
              title: '兑换券',
              memberBadge: true,
              expiry: '有效期至 2023-03-13 23:59',
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'use',
              cornerTag: '6 张',
            },
          ],
        }),
        demoBlockContext('coupon-center-list-default'),
      ),
  },
  {
    // 空态：没有券（`items` 允许为空数组）
    name: 'empty',
    label: '空列表（空态）',
    render: () =>
      couponCenterListBlock.render(couponCenterListBlock.props.parse({ activeTab: 'unused', items: [] }), demoBlockContext('coupon-center-list-empty')),
  },
  {
    // 多状态：历史页签，券取 `content/mocks/coupons.json` 里 status=history 的真实两条（一条已使用、一条已过期）
    name: 'history',
    label: '历史列表（已使用 / 已过期）',
    render: () =>
      couponCenterListBlock.render(
        couponCenterListBlock.props.parse({
          activeTab: 'history',
          items: [
            {
              id: 'cp-h1',
              status: 'history',
              faceType: 'amount',
              faceValue: '10',
              threshold: '满 79 元使用',
              title: '全场生鲜满减券',
              memberBadge: true,
              expiry: '有效期至 2023-02-28 23:59',
              scope: '仅限生鲜品类下单使用',
              actionMode: 'used',
            },
            {
              id: 'cp-h2',
              status: 'history',
              faceType: 'amount',
              faceValue: '6',
              threshold: '满 49 元使用',
              title: '乳品烘焙专享券',
              memberBadge: false,
              expiry: '有效期至 2023-02-20 23:59',
              scope: '限低温乳品与现烤烘焙使用',
              actionMode: 'expired',
            },
          ],
        }),
        demoBlockContext('coupon-center-list-history'),
      ),
  },
  {
    // 另一组真实数据：购物车券面板 `content/mocks/cart.json` 的 couponSheet（非会员券、折扣券、已膨胀券）
    name: 'cart-sheet',
    label: '购物车券面板（真实数据第二组）',
    render: () =>
      couponCenterListBlock.render(
        couponCenterListBlock.props.parse({
          activeTab: 'unused',
          items: [
            {
              id: 'cc1',
              status: 'unused',
              faceType: 'amount',
              faceValue: '8',
              threshold: '满 109 元使用',
              title: '8元连续包年续费抵扣券',
              memberBadge: false,
              expiry: '今日 23:59 到期',
              urgent: true,
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'use',
            },
            {
              id: 'cc2',
              status: 'unused',
              faceType: 'discount',
              faceValue: '8.8',
              faceUnit: '折',
              threshold: '满 999 元使用',
              title: '折扣券',
              memberBadge: false,
              expiry: '今日 23:59 到期',
              urgent: true,
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'use',
            },
            {
              id: 'cc3',
              status: 'unused',
              faceType: 'amount',
              faceValue: '4',
              threshold: '满 55 元使用',
              title: '膨胀后的会员券',
              memberBadge: true,
              expiry: '今日 23:59 到期',
              urgent: true,
              expandHint: '最高可膨胀至 12 元',
              scope: '仅限连续包年抵扣首期会费使用',
              actionMode: 'use',
              expanded: true,
            },
          ],
        }),
        demoBlockContext('coupon-center-list-cart-sheet'),
      ),
  },
]
