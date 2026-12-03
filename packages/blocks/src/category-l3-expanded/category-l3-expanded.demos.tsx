import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { categoryL3ExpandedBlock } from './index.js'
import { categoryL3ExpandedDef } from './category-l3-expanded.contract.js'

const defaultProps = categoryL3ExpandedDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '三级分类全量展开',
    render: () => categoryL3ExpandedBlock.render(categoryL3ExpandedBlock.props.parse(defaultProps), demoBlockContext('category-l3-expanded-1')),
  },
]
