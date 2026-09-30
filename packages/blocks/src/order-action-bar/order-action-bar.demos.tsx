import React from 'react'
import { demoBlockContext } from "../define.js"
import type { Demo } from '@ddmc-ds/ui'
import { orderActionBarBlock } from './index.js'

const baseCtx = (id: string) => demoBlockContext(`order-action-bar-demo-${id}`)

export const demos: Demo[] = [
  {
    name: 'pending-pay',
    label: '待支付',
    render: () =>
      orderActionBarBlock.render(
        {
          state: 'pending-pay',
          statusTitle: '等待支付（剩余 14:32 自动取消）',
          totalAmount: '89.50',
        },
        baseCtx('pending-pay'),
      ),
  },
  {
    name: 'pending-sort',
    label: '待分拣',
    render: () =>
      orderActionBarBlock.render(
        {
          state: 'pending-sort',
          statusTitle: '商品已下单，预计 18:30 前送达',
          statusNote: '如需追加商品，请尽快联系叮咚客服',
        },
        baseCtx('pending-sort'),
      ),
  },
  {
    name: 'in-transit',
    label: '配送中',
    render: () =>
      orderActionBarBlock.render(
        {
          state: 'in-transit',
          statusTitle: '尽快送达（预计 16:30 前）',
          statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
        },
        baseCtx('in-transit'),
      ),
  },
]

export default demos