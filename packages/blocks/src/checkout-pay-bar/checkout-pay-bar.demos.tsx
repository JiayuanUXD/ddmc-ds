import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutPayBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '正常支付态',
    render: () => {
      const ctx = demoBlockContext('checkout-pay-bar-demo-default')
      return checkoutPayBarBlock.render(
        {
          totalPrice: '89.50',
          totalDiscount: '已省¥21.30',
          payButtonText: '立即支付',
          disabled: false,
        },
        ctx,
      )
    },
  },
  {
    name: 'disabled',
    label: '禁用态',
    render: () => {
      const ctx = demoBlockContext('checkout-pay-bar-demo-disabled')
      return checkoutPayBarBlock.render(
        {
          totalPrice: '0.00',
          payButtonText: '立即支付',
          disabled: true,
        },
        ctx,
      )
    },
  },
]
