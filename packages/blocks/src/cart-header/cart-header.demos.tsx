import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '未达免运费门槛',
    render: () => {
      const ctx = demoBlockContext('cart-header-demo-default')
      return cartHeaderBlock.render(
        {
          siteName: '叮咚长宁站',
          deliveryNotice: '最快29分钟送达',
          freeShippingThreshold: 39,
          currentAmount: 28.5,
          notice: '还差 10.5 元免配送费',
          extraTip: '自营商品满39元免基础运费',
        },
        ctx,
      )
    },
  },
  {
    name: 'free',
    label: '已达免运费门槛',
    render: () => {
      const ctx = demoBlockContext('cart-header-demo-free')
      return cartHeaderBlock.render(
        {
          siteName: '叮咚长宁站',
          deliveryNotice: '最快29分钟送达',
          freeShippingThreshold: 39,
          currentAmount: 45.0,
          notice: '已享免运费优惠',
        },
        ctx,
      )
    },
  },
]
