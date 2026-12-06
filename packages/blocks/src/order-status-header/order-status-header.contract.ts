import { z } from 'zod'
import { blockDef } from '../define.js'

/** 订单状态行（接手 T13 新建）：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「订单详情/状态栏」25708:175997——
 * 左边大号状态文字，右边「详细信息 >」。 */
export const orderStatusHeaderProps = z.object({
  status: z.string().meta({ label: '订单状态文字（20/24/500），如「配送中」「待支付」' }),
  detailText: z.string().default('详细信息').meta({ label: '右侧入口文字，默认「详细信息」' }),
})

export const orderStatusHeaderDef = blockDef({
  name: 'OrderStatusHeader',
  label: '订单状态行',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情顶部的状态行：左边订单状态（20/24/500），右边「详细信息 >」；按 Figma 状态栏 25708:175997',
  source: 'packages/blocks/src/order-status-header',
  props: orderStatusHeaderProps,
  slots: ['content'],
  events: [{ name: 'detailPress', label: '点「详细信息」', description: '帧里没有去向设计（Q7）；订单详情页绑到履约轨迹占位浮层' }] as const,
  variants: [
    { name: 'default', label: '配送中（订单详情帧 25708:175997）', props: { status: '配送中' } },
    {
      // 多状态：待支付（订单详情页真实状态 `pendingPayment` 的 `order-detail.statusHeaderPendingPay`）
      name: 'pending-payment',
      label: '待支付',
      props: { status: '待支付' },
    },
    {
      // 多状态：待分拣（订单详情页真实状态 `pendingSorting` 的 `order-detail.statusHeaderPendingSort`）
      name: 'pending-sorting',
      label: '待分拣',
      props: { status: '待分拣' },
    },
  ],
})

export default orderStatusHeaderDef
