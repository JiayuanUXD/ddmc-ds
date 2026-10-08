import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutPriceDetailBlock } from './index.js'
import { checkoutPriceDetailDef } from './checkout-price-detail.contract.js'

// 接手 T12：示例与契约变体一一同名、props 相同（default＝提单页帧 25720:188948）
const frame = checkoutPriceDetailDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（25720:188948）',
    render: () => checkoutPriceDetailBlock.render(checkoutPriceDetailBlock.props.parse(frame), demoBlockContext('checkout-price-detail-demo-default')),
  },
]
