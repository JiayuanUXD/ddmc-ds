import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { skuSelectPanelBlock } from './index.js'
import { skuSelectPanelDef } from './sku-select-panel.contract.js'

const defaultProps = skuSelectPanelDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '加购规格聚合面板（25708:143940）',
    render: () => skuSelectPanelBlock.render(skuSelectPanelBlock.props.parse(defaultProps), demoBlockContext('sku-select-panel-1')),
  },
]
