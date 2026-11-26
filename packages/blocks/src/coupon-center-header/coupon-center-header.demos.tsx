import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { couponCenterHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '未使用',
    render: () =>
      couponCenterHeaderBlock.render(
        couponCenterHeaderBlock.props.parse({ title: '我的优惠券', activeTab: 'unused', unusedCount: 8 }),
        demoBlockContext('coupon-center-header-default'),
      ),
  },
  {
    name: 'history',
    label: '历史优惠券',
    render: () =>
      couponCenterHeaderBlock.render(
        couponCenterHeaderBlock.props.parse({ title: '我的优惠券', activeTab: 'history', unusedCount: 8 }),
        demoBlockContext('coupon-center-header-history'),
      ),
  },
]
