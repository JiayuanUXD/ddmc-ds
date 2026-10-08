import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderRewardEntryBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '叮咚鱼塘（订单详情帧 25708:176008）',
    render: () =>
      orderRewardEntryBlock.render(
        orderRewardEntryBlock.props.parse({ title: '叮咚鱼塘奖励', highlight: '20g', text: '饲料待领取' }),
        demoBlockContext('order-reward-entry-demo-default'),
      ),
  },
]
