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
  {
    // 接手 T7：传 items/quantities/checkedIds，合计、已减、件数、全选由组件按整数分计算（只勾了 c1：¥17.80、已减¥7.80、2 件）
    name: 'computed',
    label: '按商品实时计算',
    render: () => {
      const ctx = demoBlockContext('cart-settle-bar-demo-computed')
      return cartSettleBarBlock.render(
        cartSettleBarBlock.props.parse({
          items: [
            { id: 'c1', price: '8.90', originPrice: '12.80' },
            { id: 'c2', price: '19.90', originPrice: '20.89' },
          ],
          quantities: { c1: 2, c2: 1 },
          checkedIds: ['c1'],
        }),
        ctx,
      )
    },
  },
]
