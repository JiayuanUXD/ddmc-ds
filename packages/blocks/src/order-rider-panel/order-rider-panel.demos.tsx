import type { Demo } from '@ddmc-ds/ui'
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
]
