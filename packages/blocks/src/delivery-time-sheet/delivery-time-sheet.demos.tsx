import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { deliveryTimeSheetBlock } from './index.js'
import { deliveryTimeSheetDef } from './delivery-time-sheet.contract.js'

const defaultProps = deliveryTimeSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '选择送达时间（25720:191016）',
    render: () => deliveryTimeSheetBlock.render(deliveryTimeSheetBlock.props.parse(defaultProps), demoBlockContext('delivery-time-sheet-1')),
  },
]
