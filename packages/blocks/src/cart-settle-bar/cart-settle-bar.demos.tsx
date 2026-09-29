import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartSettleBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '正常结算态',
    render: () => {
      const ctx = demoBlockContext('cart-settle-bar-demo-default')
      return cartSettleBarBlock.render(
        {
          allChecked: true,
          totalPrice: '72.60',
          discountDesc: '已减¥18.10',
          selectedCount: 3,
          disabled: false,
        },
        ctx,
      )
    },
  },
  {
    name: 'empty',
    label: '未选中禁用态',
    render: () => {
      const ctx = demoBlockContext('cart-settle-bar-demo-empty')
      return cartSettleBarBlock.render(
        {
          allChecked: false,
          totalPrice: '0.00',
          selectedCount: 0,
          disabled: true,
        },
        ctx,
      )
    },
  },
]
