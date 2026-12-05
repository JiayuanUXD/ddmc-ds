import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderRiderPanelBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同（防疫头部与检测标签按 Q9 取 B 不进示例）
export const demos: Demo[] = [
  {
    name: 'default',
    label: '配送中（订单详情帧 25708:176004）',
    render: () =>
      orderRiderPanelBlock.render(orderRiderPanelBlock.props.parse({ riderName: '丁小咚', unreadCount: 2 }), demoBlockContext('order-rider-panel-demo-default')),
  },
  {
    // 多状态：不传 unreadCount（可选），不显示未读角标
    name: 'no-unread',
    label: '无未读角标',
    render: () =>
      orderRiderPanelBlock.render(orderRiderPanelBlock.props.parse({ riderName: '丁小咚' }), demoBlockContext('order-rider-panel-demo-no-unread')),
  },
  {
    // 多状态：带头像（真实数据 `order-detail.rider` 没给头像，示例用占位图）
    name: 'with-avatar',
    label: '带骑手头像',
    render: () =>
      orderRiderPanelBlock.render(
        orderRiderPanelBlock.props.parse({ riderName: '丁小咚', unreadCount: 2, avatar: placeholderImage('骑手', 48, 48) }),
        demoBlockContext('order-rider-panel-demo-with-avatar'),
      ),
  },
  {
    // 异常：未读消息数很多
    name: 'many-unread',
    label: '未读消息很多（异常）',
    render: () =>
      orderRiderPanelBlock.render(
        orderRiderPanelBlock.props.parse({ riderName: '丁小咚', unreadCount: 128 }),
        demoBlockContext('order-rider-panel-demo-many-unread'),
      ),
  },
]
