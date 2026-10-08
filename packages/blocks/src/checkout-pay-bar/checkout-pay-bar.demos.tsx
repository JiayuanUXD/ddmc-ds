import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutPayBarBlock } from './index.js'

// 接手 T12：示例与契约变体一一同名、props 相同（default＝提单页帧 25720:189034）
export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（25720:189034）',
    render: () =>
      checkoutPayBarBlock.render(
        checkoutPayBarBlock.props.parse({ amount: '88', discountText: '已优惠￥10.01' }),
        demoBlockContext('checkout-pay-bar-demo-default'),
      ),
  },
]
