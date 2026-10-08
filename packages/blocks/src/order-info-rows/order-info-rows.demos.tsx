import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderInfoRowsBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '预约时间与收货地址（订单详情帧 25708:176005）',
    render: () =>
      orderInfoRowsBlock.render(
        orderInfoRowsBlock.props.parse({
          rows: [
            { label: '预约时间', value: '11月28日 16:00-16:30' },
            { label: '收货地址', value: '鑫智汇科技产业园2号楼6楼\n叮小咚 12388889999' },
          ],
        }),
        demoBlockContext('order-info-rows-demo-default'),
      ),
  },
]
