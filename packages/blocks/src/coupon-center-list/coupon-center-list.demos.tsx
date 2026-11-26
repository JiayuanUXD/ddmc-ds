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
]
