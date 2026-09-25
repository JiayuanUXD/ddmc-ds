import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { bottomActionBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（正常可售）',
    render: () => bottomActionBarBlock.render({ cartCount: 2 }, demoBlockContext('bottom-action-bar-demo')),
  },
  {
    name: 'out-of-stock',
    label: '缺货',
    render: () => bottomActionBarBlock.render({ cartCount: 0, outOfStock: true }, demoBlockContext('bottom-action-bar-out-of-stock')),
  },
]
