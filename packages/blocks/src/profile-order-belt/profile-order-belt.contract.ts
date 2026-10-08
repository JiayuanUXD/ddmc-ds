import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 接手 T9：按 ddds src/dev/pages/我的.tsx 订单栏（:406-444）重做——5 个订单入口用 ddds 的 Figma 导出素材图（:28-32 导入，
// :142-148 的「订单类型」），不再用通用图标（复验收 §3 C3、P3-R19）；ddds 没有「我的订单 / 全部订单」标题行，第 5 项「我的订单」就是全部订单入口；
// 下面的订单跟踪卡（:433-443）一并收进来。
export const orderBeltItemSchema = z.object({
  key: z.string().meta({ label: '订单入口标识' }),
  label: z.string().meta({ label: '入口文案' }),
  image: z.string().meta({ label: '入口图标图片', description: '页面里用 $asset' }),
  badge: badgeDataSchema.optional().meta({ label: '角标', description: 'Badge 数据形状；不传不显示' }),
})

export const orderTrackingSchema = z.object({
  image: z.string().meta({ label: '商品缩略图', description: '页面里用 $asset' }),
  status: z.string().meta({ label: '订单状态' }),
  text: z.string().meta({ label: '状态说明' }),
})

export const profileOrderBeltProps = z.object({
  items: z.array(orderBeltItemSchema).meta({ label: '订单入口列表' }),
  tracking: orderTrackingSchema.optional().meta({ label: '订单跟踪卡', description: '不传不显示' }),
})

// 变体里的图片写真实页面所用素材的路径（content/assets 下，页面里用 $asset 引用）：与 ProductGallery 契约的 'radish-main.jpg' 同一做法，
// 不用 placeholderImage——22 张内嵌 SVG 占位图会让 AI 系统提示词超出 SYSTEM_PROMPT_MAX_CHARS（接手 T9 实测 81,580 字）。示例（demos）仍用占位图。
const ITEMS = [
  { key: 'unpaid', label: '待支付', image: 'profile/order/待支付.svg' },
  { key: 'unshipped', label: '待发货', image: 'profile/order/待发货.svg', badge: { count: 5 } },
  { key: 'unreviewed', label: '待评价', image: 'profile/order/待评价.svg' },
  { key: 'refund', label: '售后/退款', image: 'profile/order/售后退款.svg' },
  { key: 'all', label: '我的订单', image: 'profile/order/我的订单.svg' },
]
const TRACKING = { image: 'profile/order/product-thumb.png', status: '分拣中', text: '您的商品正在分拣打包，预计14:30-15:00送达' }

export const profileOrderBeltDef = blockDef({
  name: 'ProfileOrderBelt',
  label: '订单栏',
  version: '2.0.0',
  status: 'draft',
  summary: '「我的」页订单栏：待支付、待发货、待评价、售后/退款、我的订单 5 个入口（素材图 + 角标）与进行中订单跟踪卡',
  source: 'packages/blocks/src/profile-order-belt',
  props: profileOrderBeltProps,
  slots: ['content'],
  events: [
    {
      name: 'orderStatusPress',
      label: '点击订单入口',
      payload: z.object({
        key: z.string().meta({ label: '入口标识' }),
        label: z.string().meta({ label: '入口文案' }),
      }),
    },
    {
      name: 'trackingPress',
      label: '点击订单跟踪卡',
    },
  ] as const,
  variants: [
    { name: 'default', label: '带角标与跟踪卡（ddds 我的.tsx）', props: { items: ITEMS, tracking: TRACKING } },
    {
      name: 'empty-badge',
      label: '入口无角标',
      props: { items: ITEMS.map(({ badge: _badge, ...item }) => item), tracking: TRACKING },
    },
  ],
})

export default profileOrderBeltDef
