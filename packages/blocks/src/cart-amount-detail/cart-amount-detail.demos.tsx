import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartAmountDetailBlock } from './index.js'
import { cartAmountDetailDef } from './cart-amount-detail.contract.js'

const defaultProps = cartAmountDetailDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '金额明细（25708:106019）',
    render: () => cartAmountDetailBlock.render(cartAmountDetailBlock.props.parse(defaultProps), demoBlockContext('cart-amount-detail-1')),
  },
]
