import { z } from 'zod'
import { blockDef } from '../define.js'

/** 奖励入口（接手 T13 新建）：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「鱼塘」25708:176008——
 * 白卡一行：左边图标 + 标题，右边「红色数量 + 文字」+ 向右箭头。整卡一个入口。 */
export const orderRewardEntryProps = z.object({
  title: z.string().meta({ label: '左侧标题，如「叮咚鱼塘奖励」' }),
  highlight: z.string().optional().meta({ label: '右侧开头的红色部分，如「20g」' }),
  text: z.string().meta({ label: '右侧其余文字，如「饲料待领取」' }),
  icon: z.string().optional().meta({ label: '左侧图标 URL；不传用帧里的鱼塘图标（25708:176010 切图）' }),
})

export const orderRewardEntryDef = blockDef({
  name: 'OrderRewardEntry',
  label: '订单奖励入口',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情里的一行奖励入口：图标 + 标题，右边红色数量 + 说明 + 箭头，整卡可点；按 Figma 鱼塘 25708:176008',
  source: 'packages/blocks/src/order-reward-entry',
  props: orderRewardEntryProps,
  slots: ['content'],
  events: [{ name: 'press', label: '点整卡', description: '帧里没有去向设计（Q7）；订单详情页不绑定' }] as const,
  variants: [{ name: 'default', label: '叮咚鱼塘（订单详情帧 25708:176008）', props: { title: '叮咚鱼塘奖励', highlight: '20g', text: '饲料待领取' } }],
})

export default orderRewardEntryDef
