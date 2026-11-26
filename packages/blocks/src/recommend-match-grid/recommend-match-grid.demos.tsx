import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { recommendMatchGridBlock } from './index.js'
import { recommendMatchGridDef } from './recommend-match-grid.contract.js'

const [match, addSuccess] = recommendMatchGridDef.variants!

export const demos: Demo[] = [
  {
    name: 'match',
    label: '推荐搭配（25708:152376）',
    render: () => recommendMatchGridBlock.render(recommendMatchGridBlock.props.parse(match!.props), demoBlockContext('recommend-match-grid-0')),
  },
  {
    name: 'addSuccess',
    label: '商详加购成功（25708:150943）',
    render: () => recommendMatchGridBlock.render(recommendMatchGridBlock.props.parse(addSuccess!.props), demoBlockContext('recommend-match-grid-1')),
  },
]
