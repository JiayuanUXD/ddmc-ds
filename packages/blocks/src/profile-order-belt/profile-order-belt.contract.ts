import { z } from 'zod'
import { badgeDataSchema, iconNameSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const orderBeltItemSchema = z.object({
  key: z.string().meta({ label: '状态标识' }),
  label: z.string().meta({ label: '状态文案，如“待支付”' }),
  icon: iconNameSchema().meta({ label: '图标名称' }),
  badge: badgeDataSchema.optional().meta({
    label: '角标',
    description: 'Badge 数据形状（CONVENTIONS §7，与 TabBar/NavBar/AddToCartBar 统一）；不传或 { count: 0 } 不显示。原为 number（未读数），接手 T4 改',
  }),
})

export const profileOrderBeltProps = z.object({
  title: z.string().default('我的订单').meta({ label: '金刚区标题' }),
  allOrdersText: z.string().default('全部订单').meta({ label: '全部订单文案' }),
  items: z.array(orderBeltItemSchema).meta({ label: '订单状态项列表' }),
})

export const profileOrderBeltDef = blockDef({
  name: 'ProfileOrderBelt',
  label: '订单状态金刚区',
  version: '1.0.0',
  status: 'draft',
  summary: '个人中心订单履约状态横向快捷入口（待支付、待发货、待收货、待评价、退款售后）',
  source: 'packages/blocks/src/profile-order-belt',
  props: profileOrderBeltProps,
  slots: ['content'],
  events: [
    {
      name: 'orderStatusPress',
      label: '点击订单状态',
      payload: z.object({
        key: z.string().meta({ label: '状态标识' }),
        label: z.string().meta({ label: '状态文案' }),
      }),
    },
    {
      name: 'allOrdersPress',
      label: '点击全部订单',
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '带角标常规态',
      props: {
        title: '我的订单',
        allOrdersText: '全部订单',
        items: [
          { key: 'unpaid', label: '待支付', icon: 'Credit card', badge: { count: 1 } },
          { key: 'unshipped', label: '待发货', icon: 'Box 1' },
          { key: 'unreceived', label: '待收货', icon: 'Delivery', badge: { count: 2 } },
          { key: 'unreviewed', label: '待评价', icon: 'Comment' },
          { key: 'refund', label: '退款/售后', icon: 'Call' },
        ],
      },
    },
    {
      name: 'empty-badge',
      label: '无未读角标',
      props: {
        title: '我的订单',
        allOrdersText: '全部订单',
        items: [
          { key: 'unpaid', label: '待支付', icon: 'Credit card' },
          { key: 'unshipped', label: '待发货', icon: 'Box 1' },
          { key: 'unreceived', label: '待收货', icon: 'Delivery' },
          { key: 'unreviewed', label: '待评价', icon: 'Comment' },
          { key: 'refund', label: '退款/售后', icon: 'Call' },
        ],
      },
    },
  ],
})

export default profileOrderBeltDef
