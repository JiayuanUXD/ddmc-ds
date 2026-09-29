import { z } from 'zod'
import { blockDef } from '../define.js'

export const timelineNodeSchema = z.object({
  id: z.string().meta({ label: '节点标识' }),
  title: z.string().meta({ label: '节点标题，如“已下单”' }),
  time: z.string().optional().meta({ label: '完成时间，如“17:45”' }),
  active: z.boolean().default(false).meta({ label: '是否已达成/当前激活' }),
})

export const orderTimelineProps = z.object({
  orderStatus: z.string().meta({ label: '订单主状态标题，如“配送中”' }),
  statusDesc: z.string().meta({ label: '订单主状态详细描述' }),
  nodes: z.array(timelineNodeSchema).meta({ label: '履约节点时间轴' }),
  riderName: z.string().optional().meta({ label: '配送骑士姓名' }),
  riderPhone: z.string().optional().meta({ label: '配送骑士电话' }),
})

export const orderTimelineDef = blockDef({
  name: 'OrderTimeline',
  label: '订单履约时间轴',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情页顶部履约状态时间轴进度与配送员联系入口',
  source: 'packages/blocks/src/order-timeline',
  props: orderTimelineProps,
  slots: ['content'],
  events: [
    {
      name: 'contactRider',
      label: '联系配送员',
      payload: z.object({
        phone: z.string().meta({ label: '骑士联系电话' }),
      }),
    },
    {
      name: 'statusDetailPress',
      label: '点击查看履约详情轨迹',
      payload: z.object({}),
    },
  ] as const,
  variants: [
    {
      name: 'delivering',
      label: '配送中状态',
      props: {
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
    },
    {
      name: 'completed',
      label: '已送达完成状态',
      props: {
        orderStatus: '订单已送达',
        statusDesc: '感谢您对叮咚买菜的信任，期待再次为您服务',
        nodes: [
          { id: 'ordered', title: '已下单', time: '17:30', active: true },
          { id: 'packed', title: '打包完成', time: '17:45', active: true },
          { id: 'delivering', title: '配送中', time: '18:02', active: true },
          { id: 'finished', title: '已送达', time: '18:25', active: true },
        ],
      },
    },
  ],
})

export default orderTimelineDef
