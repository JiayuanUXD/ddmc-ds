import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderListHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（全部订单）',
    render: () =>
      orderListHeaderBlock.render(
        orderListHeaderBlock.props.parse({ title: '我的订单', activeTab: 'all' }),
        demoBlockContext('order-list-header-demo-default'),
      ),
  },
  {
    // 多状态：待支付页签（订单列表页真实状态 `activeTab` 取值之一）
    name: 'pending-pay',
    label: '待支付页签',
    render: () =>
      orderListHeaderBlock.render(
        orderListHeaderBlock.props.parse({ title: '我的订单', activeTab: 'pending-pay' }),
        demoBlockContext('order-list-header-demo-pending-pay'),
      ),
  },
  {
    // 多状态：待评价页签
    name: 'pending-review',
    label: '待评价页签',
    render: () =>
      orderListHeaderBlock.render(
        orderListHeaderBlock.props.parse({ title: '我的订单', activeTab: 'pending-review' }),
        demoBlockContext('order-list-header-demo-pending-review'),
      ),
  },
  {
    // 空态：不传 tabs（可选），不显示页签行
    name: 'no-tabs',
    label: '无页签行（空态）',
    render: () =>
      orderListHeaderBlock.render(
        orderListHeaderBlock.props.parse({ title: '我的订单', activeTab: 'all', tabs: [] }),
        demoBlockContext('order-list-header-demo-no-tabs'),
      ),
  },
]
