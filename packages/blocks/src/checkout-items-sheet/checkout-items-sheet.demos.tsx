import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutItemsSheetBlock } from './index.js'
import { checkoutItemsSheetDef } from './checkout-items-sheet.contract.js'

const defaultProps = checkoutItemsSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '查看商品清单（25720:191187）',
    render: () => checkoutItemsSheetBlock.render(checkoutItemsSheetBlock.props.parse(defaultProps), demoBlockContext('checkout-items-sheet-1')),
  },
]
