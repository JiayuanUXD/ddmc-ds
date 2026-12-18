import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderAppendCardBlock } from './index.js'
import { orderAppendCardDef } from './order-append-card.contract.js'

const defaultProps = orderAppendCardDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '待分拣追加商品',
    render: () => orderAppendCardBlock.render(orderAppendCardBlock.props.parse(defaultProps), demoBlockContext('order-append-card-1')),
  },
]
