import type { Demo } from '@ddmc-ds/ui'
import { DividerTitle } from './DividerTitle.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '猜你喜欢（默认）',
    render: () => <DividerTitle text="猜你喜欢" onPress={() => {}} />,
  },
  {
    name: 'recommend',
    label: '为你推荐',
    render: () => <DividerTitle text="为你推荐" />,
  },
  {
    name: 'compact',
    label: '紧凑（购物车）',
    render: () => <DividerTitle text="猜你喜欢" size="compact" />,
  },
]
