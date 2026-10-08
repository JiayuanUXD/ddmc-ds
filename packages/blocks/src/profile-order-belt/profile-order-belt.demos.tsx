import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileOrderBeltBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '带角标常规态',
    render: () => {
      const ctx = demoBlockContext('profile-order-belt-demo-default')
      return profileOrderBeltBlock.render(
        {
          title: '我的订单',
          allOrdersText: '全部订单',
          items: [
            { key: 'unpaid', label: '待支付', icon: 'Credit card', badge: { count: 1 } },
            { key: 'unshipped', label: '待发货', icon: 'Box 1' },
            { key: 'unreceived', label: '待收货', icon: 'Delivery', badge: { count: 2 } },
            { key: 'unreviewed', label: '待评价', icon: 'Comment' },
            { key: 'refund', label: '退款/售后', icon: 'Call' },
          ],
        },
        ctx,
      )
    },
  },
  {
    name: 'empty-badge',
    label: '无未读角标',
    render: () => {
      const ctx = demoBlockContext('profile-order-belt-demo-empty')
      return profileOrderBeltBlock.render(
        {
          title: '我的订单',
          allOrdersText: '全部订单',
          items: [
            { key: 'unpaid', label: '待支付', icon: 'Credit card' },
            { key: 'unshipped', label: '待发货', icon: 'Box 1' },
            { key: 'unreceived', label: '待收货', icon: 'Delivery' },
            { key: 'unreviewed', label: '待评价', icon: 'Comment' },
            { key: 'refund', label: '退款/售后', icon: 'Call' },
          ],
        },
        ctx,
      )
    },
  },
]
