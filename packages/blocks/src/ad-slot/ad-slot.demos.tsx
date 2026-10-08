import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { adSlotBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '占位广告（订单详情帧 25708:176020）',
    render: () => adSlotBlock.render(adSlotBlock.props.parse({}), demoBlockContext('ad-slot-demo-default')),
  },
]
