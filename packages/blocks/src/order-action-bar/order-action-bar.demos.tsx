import React from 'react'
import { demoBlockContext } from '../define.js'
import type { Demo } from '@ddmc-ds/ui'
import { orderActionBarBlock } from './index.js'

// 接手 T11：示例与契约变体一一同名、props 相同（文案出自 Figma 节点：待支付＝组件母版 10204:23480，配送中＝帧实例 25708:176003）
const baseCtx = (id: string) => demoBlockContext(`order-action-bar-demo-${id}`)

export const demos: Demo[] = [
  {
    name: 'pending-payment',
    label: '待支付（组件母版默认）',
    render: () =>
      orderActionBarBlock.render(
        {
          state: 'pendingPayment',
          statusTitle: '逾期未支付订单将自动取消',
          tip: '支付后尽快送达时间将更新，早支付早送达',
          compensationLabel: '超时补偿',
          statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
          payCountdown: '02:03',
        },
        baseCtx('pending-payment'),
      ),
  },
  {
    name: 'delivering',
    label: '配送中（订单详情帧 25708:176003）',
    render: () =>
      orderActionBarBlock.render(
        {
          state: 'delivering',
          statusTitle: '尽快送达（预计16:30前）',
          compensationLabel: '超时补偿',
          statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
        },
        baseCtx('delivering'),
      ),
  },
  {
    name: 'delivering-add-items',
    label: '配送中·显示追加商品（布尔属性 Show 追单按钮=true）',
    render: () =>
      orderActionBarBlock.render(
        {
          state: 'delivering',
          statusTitle: '尽快送达（预计16:30前）',
          compensationLabel: '超时补偿',
          statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
          showAddItems: true,
        },
        baseCtx('delivering-add-items'),
      ),
  },
]

export default demos
