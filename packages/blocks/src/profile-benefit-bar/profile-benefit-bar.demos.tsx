import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileBenefitBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '优惠券、积分、余额（「我的」页）',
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
  {
    // 空态：没有权益项（`items` 允许为空数组）
    name: 'empty',
    label: '空权益条（空态）',
    render: () => profileBenefitBarBlock.render({ items: [] }, demoBlockContext('profile-benefit-bar-demo-empty')),
  },
  {
    // 边界：只有一项（真实数据 `profile.benefitBar.items` 的第一项）
    name: 'single-item',
    label: '单项权益',
    render: () =>
      profileBenefitBarBlock.render(
        { items: [{ key: 'coupon', value: '0', label: '优惠券' }] },
        demoBlockContext('profile-benefit-bar-demo-single-item'),
      ),
  },
  {
    // 多状态：两项（真实数据的前两项）
    name: 'two-items',
    label: '两项权益',
    render: () =>
      profileBenefitBarBlock.render(
        {
          items: [
            { key: 'coupon', value: '0', label: '优惠券' },
            { key: 'points', value: '0', label: '福利·积分' },
          ],
        },
        demoBlockContext('profile-benefit-bar-demo-two-items'),
      ),
  },
]
