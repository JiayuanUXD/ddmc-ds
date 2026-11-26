import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { miniProductFeedBlock } from './index.js'
import { miniProductFeedDef } from './mini-product-feed.contract.js'

const defaultProps = miniProductFeedDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: 'mini商详滑卡（25708:152116）',
    render: () => miniProductFeedBlock.render(miniProductFeedBlock.props.parse(defaultProps), demoBlockContext('mini-product-feed-1')),
  },
]
