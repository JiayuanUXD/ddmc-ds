import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileOrderBeltBlock } from './index.js'

// 接手 T9：入口图标用占位图（真实页面用 $asset content/assets/profile/order/ 下的 Figma 导出素材）。
const ITEMS = [
  { key: 'unpaid', label: '待支付', image: placeholderImage('待支付', 24, 24) },
  { key: 'unshipped', label: '待发货', image: placeholderImage('待发货', 24, 24), badge: { count: 5 } },
  { key: 'unreviewed', label: '待评价', image: placeholderImage('待评价', 24, 24) },
  { key: 'refund', label: '售后/退款', image: placeholderImage('售后', 24, 24) },
  { key: 'all', label: '我的订单', image: placeholderImage('订单', 24, 24) },
]
const TRACKING = { image: placeholderImage('商品', 88, 88), status: '分拣中', text: '您的商品正在分拣打包，预计14:30-15:00送达' }

export const demos: Demo[] = [
  {
    name: 'default',
    label: '带角标与跟踪卡（「我的」页）',
    render: () => profileOrderBeltBlock.render({ items: ITEMS, tracking: TRACKING }, demoBlockContext('profile-order-belt-demo-default')),
  },
  {
    name: 'empty-badge',
    label: '入口无角标',
    render: () =>
      profileOrderBeltBlock.render(
        { items: ITEMS.map(({ badge: _badge, ...item }) => item), tracking: TRACKING },
        demoBlockContext('profile-order-belt-demo-empty-badge'),
      ),
  },
  {
    // 空态：没有订单入口（`items` 允许为空数组）
    name: 'empty',
    label: '空订单入口（空态）',
    render: () => profileOrderBeltBlock.render({ items: [] }, demoBlockContext('profile-order-belt-demo-empty')),
  },
  {
    // 多状态：不传 tracking（可选），不显示订单跟踪卡
    name: 'no-tracking',
    label: '无订单跟踪卡',
    render: () => profileOrderBeltBlock.render({ items: ITEMS }, demoBlockContext('profile-order-belt-demo-no-tracking')),
  },
]
