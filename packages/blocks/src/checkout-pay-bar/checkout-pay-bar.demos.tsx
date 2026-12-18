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
  {
    // 多状态：不传 discountText（可选），不显示已优惠金额
    name: 'no-discount',
    label: '无优惠文案',
    render: () =>
      checkoutPayBarBlock.render(checkoutPayBarBlock.props.parse({ amount: '88' }), demoBlockContext('checkout-pay-bar-demo-no-discount')),
  },
  {
    // 边界：待支付金额为 0
    name: 'zero-amount',
    label: '金额为 0',
    render: () =>
      checkoutPayBarBlock.render(
        checkoutPayBarBlock.props.parse({ amount: '0', discountText: '已优惠￥10.01' }),
        demoBlockContext('checkout-pay-bar-demo-zero-amount'),
      ),
  },
  {
    // 异常：金额位数较多（千位与小数）
    name: 'large-amount',
    label: '大金额（异常）',
    render: () =>
      checkoutPayBarBlock.render(
        checkoutPayBarBlock.props.parse({ amount: '1288.50', discountText: '已优惠￥10.01' }),
        demoBlockContext('checkout-pay-bar-demo-large-amount'),
      ),
  },
]
