import { z } from 'zod'
import { badgeDataSchema, placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 接手 T9：「我的」页的订单栏（设计参考 Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）重做——5 个订单入口用 Figma 导出素材图，
// 不再用通用图标（复验收 §3 C3、P3-R19）；没有「我的订单 / 全部订单」标题行，第 5 项「我的订单」就是全部订单入口；
// 下面的订单跟踪卡一并收进来。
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

// 变体的图片用占位图（接手 T9 修复轮 1：主体曾改成裸素材路径来压系统提示词字数，离线生成的页面图片会坏；现在提示词由压缩第 ④ 步省略 data: URI）
const ITEMS = [
  { key: 'unpaid', label: '待支付', image: placeholderImage('待支付', 24, 24) },
  { key: 'unshipped', label: '待发货', image: placeholderImage('待发货', 24, 24), badge: { count: 5 } },
  { key: 'unreviewed', label: '待评价', image: placeholderImage('待评价', 24, 24) },
  { key: 'refund', label: '售后/退款', image: placeholderImage('售后', 24, 24) },
  { key: 'all', label: '我的订单', image: placeholderImage('订单', 24, 24) },
]
const TRACKING = { image: placeholderImage('商品', 88, 88), status: '分拣中', text: '您的商品正在分拣打包，预计14:30-15:00送达' }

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
    { name: 'default', label: '带角标与跟踪卡（「我的」页）', props: { items: ITEMS, tracking: TRACKING } },
    {
      name: 'empty-badge',
      label: '入口无角标',
      props: { items: ITEMS.map(({ badge: _badge, ...item }) => item), tracking: TRACKING },
    },
    {
      // 空态：没有订单入口（`items` 允许为空数组）
      name: 'empty',
      label: '空订单入口（空态）',
      props: { items: [] },
    },
    {
      // 多状态：不传 tracking（可选），不显示订单跟踪卡
      name: 'no-tracking',
      label: '无订单跟踪卡',
      props: { items: ITEMS },
    },
  ],
})

export default profileOrderBeltDef
