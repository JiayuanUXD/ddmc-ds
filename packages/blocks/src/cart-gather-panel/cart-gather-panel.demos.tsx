import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartGatherPanelBlock } from './index.js'
import { cartGatherPanelDef } from './cart-gather-panel.contract.js'

const defaultProps = cartGatherPanelDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '凑单弹窗（25708:106344）',
    render: () => cartGatherPanelBlock.render(cartGatherPanelBlock.props.parse(defaultProps), demoBlockContext('cart-gather-panel-1')),
  },
]
