import type { Demo } from '@ddmc-ds/ui'
import { AddToCartBar } from './AddToCartBar.js'

// P1-R11：没有传回调时，购物车/收藏图标与「加入购物车」主按钮都会各自降级为不可交互元素（见
// AddToCartBar.tsx、Button.tsx）——都传上去，示例才展示真正可交互的控件。
const handlers = { onPress: () => {}, onCartPress: () => {}, onFavoritePress: () => {}, onAssistantPress: () => {} }

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（正常可售）',
    render: () => <AddToCartBar badge={{ count: 2 }} {...handlers} />,
  },
  {
    name: 'empty-cart',
    label: '购物车为空',
    render: () => <AddToCartBar {...handlers} />,
  },
  {
    name: 'out-of-stock',
    label: '缺货',
    render: () => <AddToCartBar outOfStock {...handlers} />,
  },
  {
    name: 'favorited',
    label: '已收藏',
    render: () => <AddToCartBar badge={{ count: 2 }} favorited {...handlers} />,
  },
]
