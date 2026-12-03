import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { homeModalCardBlock } from './index.js'
import { homeModalCardDef } from './home-modal-card.contract.js'

const [campaign, grid, notice] = homeModalCardDef.variants!

export const demos: Demo[] = [
  {
    name: 'campaign',
    label: '大促',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(campaign!.props), demoBlockContext('home-modal-card-0')),
  },
  {
    name: 'grid',
    label: '网格',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(grid!.props), demoBlockContext('home-modal-card-1')),
  },
  {
    name: 'notice',
    label: '公告',
    render: () => homeModalCardBlock.render(homeModalCardBlock.props.parse(notice!.props), demoBlockContext('home-modal-card-2')),
  },
]
