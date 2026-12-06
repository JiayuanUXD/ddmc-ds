import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 小哥面板（接手 T13 新建）：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「小哥面板」实例 25708:176004（组件 10204:53878）——
 * 骑手头像与名字，右边「在线联系」（带未读数角标）与「拨打电话」两个入口。
 * 组件母版里还有「安心配送」防疫头部（10204:53704）与 4 个检测标签（10204:53736），帧实例里都是 visible=false；
 * 按 Q9 取 B（治理项 rules.epidemicContent）保留为可选参数 safetyNote / checkTags，不传不渲染。 */
export const orderRiderPanelProps = z.object({
  riderName: z.string().meta({ label: '骑手名字（14/16/400），如「丁小咚」' }),
  avatar: z.string().optional().meta({ label: '骑手头像 URL；不传用帧里的骑手默认头像（2922:18848 切图）' }),
  unreadCount: z.number().int().min(0).optional().meta({ label: '「在线联系」右上角的未读数角标；不传或 0 不显示' }),
  safetyNote: z.string().optional().meta({ label: '母版顶部「安心配送」头部的说明文字；帧里隐藏，不传不显示（Q9 取 B）' }),
  checkTags: z.array(z.string()).optional().meta({ label: '母版底部的检测标签行；帧里隐藏，不传不显示（Q9 取 B）' }),
})

export const orderRiderPanelDef = blockDef({
  name: 'OrderRiderPanel',
  label: '小哥面板',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情的配送员卡片：头像与名字，右边「在线联系」（带未读角标）与「拨打电话」；按 Figma 小哥面板 10204:53878（帧实例 25708:176004）',
  source: 'packages/blocks/src/order-rider-panel',
  props: orderRiderPanelProps,
  slots: ['content'],
  events: [
    { name: 'chatPress', label: '点「在线联系」', description: '帧里没有去向设计（Q7）；订单详情页绑到联系配送员占位浮层' },
    { name: 'callPress', label: '点「拨打电话」', description: '帧里没有去向设计（Q7）；订单详情页绑到联系配送员占位浮层' },
  ] as const,
  variants: [
    { name: 'default', label: '配送中（订单详情帧 25708:176004）', props: { riderName: '丁小咚', unreadCount: 2 } },
    {
      // 多状态：不传 unreadCount（可选），不显示未读角标
      name: 'no-unread',
      label: '无未读角标',
      props: { riderName: '丁小咚' },
    },
    {
      // 多状态：带头像（真实数据 `order-detail.rider` 没给头像，示例用占位图）
      name: 'with-avatar',
      label: '带骑手头像',
      props: { riderName: '丁小咚', unreadCount: 2, avatar: placeholderImage('骑手', 48, 48) },
    },
    {
      // 异常：未读消息数很多
      name: 'many-unread',
      label: '未读消息很多（异常）',
      props: { riderName: '丁小咚', unreadCount: 128 },
    },
  ],
})

export default orderRiderPanelDef
