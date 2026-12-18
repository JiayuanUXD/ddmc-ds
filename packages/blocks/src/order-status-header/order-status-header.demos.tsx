import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderStatusHeaderBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '配送中（订单详情帧 25708:175997）',
    render: () => orderStatusHeaderBlock.render(orderStatusHeaderBlock.props.parse({ status: '配送中' }), demoBlockContext('order-status-header-demo-default')),
  },
  {
    // 多状态：待支付（订单详情页真实状态 `pendingPayment` 的 `order-detail.statusHeaderPendingPay`）
    name: 'pending-payment',
    label: '待支付',
    render: () =>
      orderStatusHeaderBlock.render(
        orderStatusHeaderBlock.props.parse({ status: '待支付' }),
        demoBlockContext('order-status-header-demo-pending-payment'),
      ),
  },
  {
    // 多状态：待分拣（订单详情页真实状态 `pendingSorting` 的 `order-detail.statusHeaderPendingSort`）
    name: 'pending-sorting',
    label: '待分拣',
    render: () =>
      orderStatusHeaderBlock.render(
        orderStatusHeaderBlock.props.parse({ status: '待分拣' }),
        demoBlockContext('order-status-header-demo-pending-sorting'),
      ),
  },
  // 楼层只有 status 与 detailText 两个参数、真实页面三种状态已全部覆盖，没有再补第三个不编造数据的示例
]
