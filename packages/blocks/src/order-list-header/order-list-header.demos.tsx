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
]
