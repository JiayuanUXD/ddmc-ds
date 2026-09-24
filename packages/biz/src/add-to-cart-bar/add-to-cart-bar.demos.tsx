import type { Demo } from '@ddmc-ds/ui'
import { AddToCartBar } from './AddToCartBar.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（正常可售）',
    render: () => <AddToCartBar cartCount={2} />,
  },
  {
    name: 'out-of-stock',
    label: '缺货',
    render: () => <AddToCartBar cartCount={0} outOfStock />,
  },
  {
    name: 'favorited',
    label: '已收藏',
    render: () => <AddToCartBar cartCount={2} favorited />,
  },
]
