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
        couponCenterHeaderBlock.props.parse({ title: '我的优惠券', mode: 'history', historyTab: 'used', activeTab: 'history', unusedCount: 8 }),
        demoBlockContext('coupon-center-header-history'),
      ),
  },
  {
    // 边界：没有未使用的优惠券
    name: 'zero-unused',
    label: '未使用 0 张',
    render: () =>
      couponCenterHeaderBlock.render(
        couponCenterHeaderBlock.props.parse({ title: '我的优惠券', activeTab: 'unused', unusedCount: 0 }),
        demoBlockContext('coupon-center-header-zero-unused'),
      ),
  },
  {
    // 异常：未使用张数很多
    name: 'many-unused',
    label: '未使用很多张（异常）',
    render: () =>
      couponCenterHeaderBlock.render(
        couponCenterHeaderBlock.props.parse({ title: '我的优惠券', activeTab: 'unused', unusedCount: 128 }),
        demoBlockContext('coupon-center-header-many-unused'),
      ),
  },
  {
    // 多状态：历史页签且没有未使用的优惠券（真实页面 `activeTab` 变量与 `unusedCount` 的组合）
    name: 'history-zero',
    label: '历史页签、未使用 0 张',
    render: () =>
      couponCenterHeaderBlock.render(
        couponCenterHeaderBlock.props.parse({ title: '我的优惠券', mode: 'history', historyTab: 'used', activeTab: 'history', unusedCount: 0 }),
        demoBlockContext('coupon-center-header-history-zero'),
      ),
  },
]
