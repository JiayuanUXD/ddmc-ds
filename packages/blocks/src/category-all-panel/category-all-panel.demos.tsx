import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { categoryAllPanelBlock } from './index.js'
import { categoryAllPanelDef } from './category-all-panel.contract.js'

const defaultProps = categoryAllPanelDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '全部分类聚合面板',
    render: () => categoryAllPanelBlock.render(categoryAllPanelBlock.props.parse(defaultProps), demoBlockContext('category-all-panel-1')),
  },
]
