import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileBenefitBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '优惠券、积分、余额（ddds 我的.tsx）',
    render: () =>
      profileBenefitBarBlock.render(
        {
          items: [
            { key: 'coupon', value: '0', label: '优惠券' },
            { key: 'points', value: '0', label: '福利·积分' },
            { key: 'balance', value: '0.00', label: '余额·充值(元)' },
          ],
        },
        demoBlockContext('profile-benefit-bar-demo-default'),
      ),
  },
]
