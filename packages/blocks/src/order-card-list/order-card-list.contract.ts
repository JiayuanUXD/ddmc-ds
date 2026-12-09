import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const orderActionSchema = z.object({
  key: z.string().meta({ label: '操作标识' }),
  label: z.string().meta({ label: '按钮文案', description: '如「修改订单信息」「分享」「去支付06:03」「催单」「追加商品」' }),
  variant: z.enum(['neutral', 'secondary', 'primary']).default('neutral').meta({ label: '按钮样式' }),
})

const orderCardSchema = z.object({
  id: z.string().meta({ label: '订单 id' }),
  tabGroup: z.enum(['pending-pay', 'pending-receive', 'pending-review']).meta({ label: '所属页签分类' }),
  time: z.string().meta({ label: '下单时间', description: '如「2017-11-16 18:23:21」' }),
  statusText: z.string().meta({ label: '状态文案', description: '如「待支付」「待分拣」「分拣中」' }),
  thumbnails: z.array(z.string()).meta({ label: '商品缩略图列表（最多显示 5 张）' }),
  hasMoreThumbnails: z.boolean().default(true).meta({ label: '是否显示缩略图省略号' }),
  itemCount: z.number().int().min(1).meta({ label: '商品总件数' }),
  totalPrice: z.string().meta({ label: '实付金额', description: '如「10.50」' }),
  feeNote: z.string().default('(含配送费 ¥5.00)').meta({ label: '配送费说明' }),
  showMore: z.boolean().default(true).meta({ label: '是否显示左下角「更多」' }),
  actions: z.array(orderActionSchema).default([]).meta({ label: '底部操作按钮列表' }),
})

export const orderCardListProps = z.object({
  activeTab: z.enum(['all', 'pending-pay', 'pending-receive', 'pending-review']).default('all').meta({ label: '当前筛选页签' }),
  orders: z.array(orderCardSchema).default([]).meta({ label: '订单卡片列表' }),
})

const DEMO_THUMB = placeholderImage('元气森林', 120, 120)

const DEMO_ORDERS = [
  {
    id: 'ord-1',
    tabGroup: 'pending-pay' as const,
    time: '2017-11-16 18:23:21',
    statusText: '待支付',
    thumbnails: [DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB],
    hasMoreThumbnails: true,
    itemCount: 3,
    totalPrice: '10.50',
    feeNote: '(含配送费 ¥5.00)',
    showMore: true,
    actions: [
      { key: 'edit', label: '修改订单信息', variant: 'neutral' as const },
      { key: 'share', label: '分享', variant: 'neutral' as const },
      { key: 'pay', label: '去支付06:03', variant: 'primary' as const },
    ],
  },
  {
    id: 'ord-2',
    tabGroup: 'pending-receive' as const,
    time: '2017-11-16 18:23:21',
    statusText: '待分拣',
    thumbnails: [DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB],
    hasMoreThumbnails: true,
    itemCount: 3,
    totalPrice: '10.50',
    feeNote: '(含配送费 ¥5.00)',
    showMore: true,
    actions: [
      { key: 'share', label: '分享', variant: 'neutral' as const },
      { key: 'urge', label: '催单', variant: 'neutral' as const },
      { key: 'append', label: '追加商品', variant: 'secondary' as const },
    ],
  },
  {
    id: 'ord-3',
    tabGroup: 'pending-receive' as const,
    time: '2017-11-16 18:23:21',
    statusText: '分拣中',
    thumbnails: [DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB],
    hasMoreThumbnails: true,
    itemCount: 3,
    totalPrice: '10.50',
    feeNote: '(含配送费 ¥5.00)',
    showMore: false,
    actions: [],
  },
]

export const orderCardListDef = blockDef({
  name: 'OrderCardList',
  label: '订单卡片列表',
  version: '1.0.0',
  status: 'draft',
  summary: '订单列表主体：展示下单时间、状态、商品缩略图泳道、实付汇总及操作按钮组，支持按页签状态筛选',
  source: 'packages/blocks/src/order-card-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:176170' },
  props: orderCardListProps,
  slots: ['content'],
  events: [
    {
      name: 'cardPress',
      label: '点击订单进入详情',
      payload: z.object({ id: z.string().meta({ label: '订单 id' }) }),
    },
    {
      name: 'morePress',
      label: '点击左下角更多',
      payload: z.object({ id: z.string().meta({ label: '订单 id' }) }),
    },
    {
      name: 'actionPress',
      label: '点击订单底部操作按钮',
      payload: z.object({
        id: z.string().meta({ label: '订单 id' }),
        action: z.string().meta({ label: '操作标识' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（待支付/待分拣/分拣中）',
      props: { activeTab: 'all', orders: DEMO_ORDERS },
    },
    {
      // 空态：没有订单（`orders` 允许为空数组）
      name: 'empty',
      label: '空订单列表（空态）',
      props: { activeTab: 'all', orders: [] },
    },
    {
      // 边界：只有一个订单（真实数据 `order-list.orders` 的第一项）
      name: 'single-order',
      label: '单个订单',
      props: {
        activeTab: 'all',
        orders: [
          {
            id: 'ord-pending-pay',
            tabGroup: 'pending-pay',
            time: '2017-11-16 18:23:21',
            statusText: '待支付',
            thumbnails: [placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120)],
            hasMoreThumbnails: true,
            itemCount: 3,
            totalPrice: '10.50',
            feeNote: '(含配送费 ¥5.00)',
            showMore: true,
            actions: [
              { key: 'edit', label: '修改订单信息', variant: 'neutral' },
              { key: 'share', label: '分享', variant: 'neutral' },
              { key: 'pay', label: '去支付06:03', variant: 'primary' },
            ],
          },
        ],
      },
    },
    {
      // 多状态：待支付页签（订单列表页真实状态 `activeTab` 取值之一）
      name: 'pending-pay-tab',
      label: '待支付页签',
      props: {
        activeTab: 'pending-pay',
        orders: [
          {
            id: 'ord-pending-pay',
            tabGroup: 'pending-pay',
            time: '2017-11-16 18:23:21',
            statusText: '待支付',
            thumbnails: [placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120), placeholderImage('元气森林', 120, 120)],
            hasMoreThumbnails: true,
            itemCount: 3,
            totalPrice: '10.50',
            feeNote: '(含配送费 ¥5.00)',
            showMore: true,
            actions: [
              { key: 'edit', label: '修改订单信息', variant: 'neutral' },
              { key: 'share', label: '分享', variant: 'neutral' },
              { key: 'pay', label: '去支付06:03', variant: 'primary' },
            ],
          },
        ],
      },
    },
  ],
})

export default orderCardListDef
