import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderTimelineBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'delivering',
    label: '配送中状态',
    render: () => {
      const ctx = demoBlockContext('order-timeline-demo-delivering')
      return orderTimelineBlock.render(
        {
          orderStatus: '商品正在极速配送中',
          statusDesc: '叮咚骑士正在赶往您的收货地址，请注意接听电话',
          riderName: '李师傅',
          riderPhone: '13912345678',
          nodes: [
            { id: 'ordered', title: '已下单', time: '17:30', active: true },
            { id: 'packed', title: '打包完成', time: '17:45', active: true },
            { id: 'delivering', title: '配送中', time: '18:02', active: true },
            { id: 'finished', title: '已送达', active: false },
          ],
        },
        ctx,
      )
    },
  },
  {
    name: 'completed',
    label: '已送达完成状态',
    render: () => {
      const ctx = demoBlockContext('order-timeline-demo-completed')
      return orderTimelineBlock.render(
        {
          orderStatus: '订单已送达',
          statusDesc: '感谢您对叮咚买菜的信任，期待再次为您服务',
          nodes: [
            { id: 'ordered', title: '已下单', time: '17:30', active: true },
            { id: 'packed', title: '打包完成', time: '17:45', active: true },
            { id: 'delivering', title: '配送中', time: '18:02', active: true },
            { id: 'finished', title: '已送达', time: '18:25', active: true },
          ],
        },
        ctx,
      )
    },
  },
]
