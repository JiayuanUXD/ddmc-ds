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
  {
    name: 'computed',
    label: '按商品实时计算差额',
    render: () => {
      const ctx = demoBlockContext('cart-header-demo-computed')
      return cartHeaderBlock.render(
        {
          siteName: '叮咚长宁站',
          deliveryNotice: '最快29分钟送达',
          freeShippingThreshold: 39,
          extraTip: '自营生鲜满39元免基础运费',
          items: [
            { id: 'c1', price: '8.90' },
            { id: 'c2', price: '19.90' },
          ],
          quantities: { c1: 2, c2: 1 },
          checkedIds: ['c1'],
        },
        ctx,
      )
    },
  },
]
