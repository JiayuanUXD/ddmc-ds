import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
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
  {
    // 多状态：不传 highlight（可选），不显示高亮数字
    name: 'no-highlight',
    label: '无高亮数字',
    render: () =>
      orderRewardEntryBlock.render(
        orderRewardEntryBlock.props.parse({ title: '叮咚鱼塘奖励', text: '饲料待领取' }),
        demoBlockContext('order-reward-entry-demo-no-highlight'),
      ),
  },
  {
    // 多状态：带图标（真实数据 `order-detail.reward` 没给图标，示例用占位图）
    name: 'with-icon',
    label: '带图标',
    render: () =>
      orderRewardEntryBlock.render(
        orderRewardEntryBlock.props.parse({
          title: '叮咚鱼塘奖励',
          highlight: '20g',
          text: '饲料待领取',
          icon: placeholderImage('鱼塘', 40, 40),
        }),
        demoBlockContext('order-reward-entry-demo-with-icon'),
      ),
  },
  // 楼层只有 title / highlight / text / icon 四个参数，真实数据只有一组，再补会与上面重复
]
