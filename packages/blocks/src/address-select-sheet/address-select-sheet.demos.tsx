import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { addressSelectSheetBlock } from './index.js'
import { addressSelectSheetDef } from './address-select-sheet.contract.js'

const defaultProps = addressSelectSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '选择收货地址（25720:189849）',
    render: () => addressSelectSheetBlock.render(addressSelectSheetBlock.props.parse(defaultProps), demoBlockContext('address-select-sheet-1')),
  },
]
