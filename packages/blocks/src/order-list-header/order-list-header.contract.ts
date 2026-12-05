import { z } from 'zod'
import { blockDef } from '../define.js'

const orderTabSchema = z.object({
  key: z.enum(['all', 'pending-pay', 'pending-receive', 'pending-review']).meta({ label: '页签键' }),
  label: z.string().meta({ label: '页签文案' }),
})

export const orderListHeaderProps = z.object({
  title: z.string().default('我的订单').meta({ label: '页面标题' }),
  activeTab: z.enum(['all', 'pending-pay', 'pending-receive', 'pending-review']).default('all').meta({ label: '当前选中的订单状态页签' }),
  tabs: z
    .array(orderTabSchema)
    .default([
      { key: 'all', label: '全部' },
      { key: 'pending-pay', label: '待支付' },
      { key: 'pending-receive', label: '待收货' },
      { key: 'pending-review', label: '待评价' },
    ])
    .meta({ label: '订单状态页签列表' }),
  frequentTitle: z.string().default('最近常买的商品').meta({ label: '常购入口左侧文案' }),
  frequentActionText: z.string().default('常购清单').meta({ label: '常购入口按钮文案' }),
})

export const orderListHeaderDef = blockDef({
  name: 'OrderListHeader',
  label: '订单列表头部',
  version: '1.0.0',
  status: 'draft',
  summary: '我的订单顶部导航（返回/标题/购物车/搜索）、四状态页签与「最近常买的商品」快捷入口条',
  source: 'packages/blocks/src/order-list-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:176170' },
  props: orderListHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'searchPress', label: '点击搜索' },
    {
      name: 'tabChange',
      label: '切换订单状态页签',
      payload: z.object({ key: z.enum(['all', 'pending-pay', 'pending-receive', 'pending-review']).meta({ label: '选中的页签键' }) }),
    },
    { name: 'frequentPress', label: '点击常购清单' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（全部订单）',
      props: { title: '我的订单', activeTab: 'all' },
    },
    {
      // 多状态：待支付页签（订单列表页真实状态 `activeTab` 取值之一）
      name: 'pending-pay',
      label: '待支付页签',
      props: { title: '我的订单', activeTab: 'pending-pay' },
    },
    {
      // 多状态：待评价页签
      name: 'pending-review',
      label: '待评价页签',
      props: { title: '我的订单', activeTab: 'pending-review' },
    },
    {
      // 空态：不传 tabs（可选），不显示页签行
      name: 'no-tabs',
      label: '无页签行（空态）',
      props: { title: '我的订单', activeTab: 'all', tabs: [] },
    },
  ],
})

export default orderListHeaderDef
