import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { bottomActionBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（正常可售）',
    render: () => bottomActionBarBlock.render({ badge: { count: 2 } }, demoBlockContext('bottom-action-bar-demo')),
  },
  {
    name: 'out-of-stock',
    label: '缺货',
    render: () => bottomActionBarBlock.render({ outOfStock: true }, demoBlockContext('bottom-action-bar-out-of-stock')),
  },
  {
    // 空态：购物车为空，不传 badge（角标不渲染）
    name: 'empty-cart',
    label: '购物车为空（不显示角标）',
    render: () => bottomActionBarBlock.render({}, demoBlockContext('bottom-action-bar-empty-cart')),
  },
  {
    // 多状态：已收藏（收藏图标选中态）
    name: 'favorited',
    label: '已收藏',
    render: () => bottomActionBarBlock.render({ badge: { count: 2 }, favorited: true }, demoBlockContext('bottom-action-bar-favorited')),
  },
  {
    // 异常：角标数量超过上限，按 max 显示「99+」
    name: 'badge-overflow',
    label: '角标超过上限（显示 99+）',
    render: () => bottomActionBarBlock.render({ badge: { count: 128, max: 99 } }, demoBlockContext('bottom-action-bar-badge-overflow')),
  },
]
