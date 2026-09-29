import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutAddressDeliveryBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '已有收货地址',
    render: () => {
      const ctx = demoBlockContext('checkout-address-demo-default')
      return checkoutAddressDeliveryBlock.render(
        {
          name: '张先生',
          phone: '138****8888',
          tag: '家',
          address: '上海市长宁区金钟路968号凌空SOHO 1号楼 502室',
          deliveryTime: '今天 18:30-19:00 送达',
          deliveryType: '叮咚专送',
        },
        ctx,
      )
    },
  },
  {
    name: 'empty-address',
    label: '未填写收货地址',
    render: () => {
      const ctx = demoBlockContext('checkout-address-demo-empty')
      return checkoutAddressDeliveryBlock.render(
        {
          deliveryTime: '最快29分钟送达',
          deliveryType: '叮咚专送',
        },
        ctx,
      )
    },
  },
]
