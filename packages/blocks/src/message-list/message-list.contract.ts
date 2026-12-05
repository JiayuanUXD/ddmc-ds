import { z } from 'zod'
import { blockDef } from '../define.js'

const messageItemSchema = z.object({
  id: z.string().meta({ label: '消息频道 id' }),
  title: z.string().meta({ label: '频道名称', description: '如「订阅消息」「骑手消息」「客服消息」' }),
  preview: z.string().meta({ label: '最新消息摘要' }),
  time: z.string().meta({ label: '时间文案', description: '如「2022-6-22 09:30」' }),
  unread: z.number().int().min(0).default(0).meta({ label: '未读数' }),
  channel: z
    .enum(['subscribe', 'reminder', 'farm', 'rider', 'service', 'notice'])
    .meta({ label: '频道图标与配色类型' }),
})

export const messageListProps = z.object({
  items: z.array(messageItemSchema).default([]).meta({ label: '消息频道列表' }),
  allRead: z.boolean().default(false).meta({ label: '是否全部已读', description: '为 true 时隐藏全部未读红点' }),
})

const DEMO_ITEMS = [
  { id: 'subscribe', title: '订阅消息', preview: '宝妈严选上新啦~', time: '2022-6-22 09:30', unread: 20, channel: 'subscribe' as const },
  { id: 'reminder', title: '提醒消息', preview: '您关注的【家庭乐享套餐】有豆制豆制品组到...', time: '2022-6-22 08:30', unread: 12, channel: 'reminder' as const },
  { id: 'farm', title: '叮咚农场', preview: '叮咚~最高水滴量限时发放~！', time: '2022-6-22 06:30', unread: 2, channel: 'farm' as const },
  { id: 'rider', title: '骑手消息', preview: '丁晓咚：叮咚买菜已经帮您放在门口，请尽快...', time: '2022-6-21 20:30', unread: 99, channel: 'rider' as const },
  { id: 'service', title: '客服消息', preview: '您的最新客服消息是如下内容：', time: '2022-6-21 10:30', unread: 3, channel: 'service' as const },
  { id: 'notice', title: '重要通知', preview: '关站通知', time: '2022-6-21 09:30', unread: 1, channel: 'notice' as const },
]

export const messageListDef = blockDef({
  name: 'MessageList',
  label: '消息频道列表',
  version: '1.0.0',
  status: 'draft',
  summary: '消息中心主体白色卡片：按频道展示彩色图标、标题、摘要、时间与未读红点',
  source: 'packages/blocks/src/message-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:25349' },
  props: messageListProps,
  slots: ['content'],
  events: [
    {
      name: 'itemPress',
      label: '点击消息频道',
      payload: z.object({ id: z.string().meta({ label: '消息频道 id' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（6 个消息频道）',
      props: { items: DEMO_ITEMS, allRead: false },
    },
    {
      // 空态：没有消息（`items` 允许为空数组）
      name: 'empty',
      label: '空消息列表（空态）',
      props: { items: [], allRead: false },
    },
    {
      // 多状态：全部已读（allRead 取 true，不显示未读角标）
      name: 'all-read',
      label: '全部已读',
      props: { items: DEMO_ITEMS, allRead: true },
    },
    {
      // 边界：只有一个消息频道（真实数据 `message-center.items` 的第一项）
      name: 'single-item',
      label: '单个消息频道',
      props: {
        items: [{ id: 'subscribe', title: '订阅消息', preview: '宝妈严选上新啦~', time: '2022-6-22 09:30', unread: 20, channel: 'subscribe' }],
        allRead: false,
      },
    },
  ],
})

export default messageListDef
