import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderRemarkSheetBlock } from './index.js'
import { orderRemarkSheetDef } from './order-remark-sheet.contract.js'

const defaultProps = orderRemarkSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单备注（25720:189272）',
    render: () => orderRemarkSheetBlock.render(orderRemarkSheetBlock.props.parse(defaultProps), demoBlockContext('order-remark-sheet-1')),
  },
]
