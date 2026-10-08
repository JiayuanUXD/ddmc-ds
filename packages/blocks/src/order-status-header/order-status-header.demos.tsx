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
]
