import { z } from 'zod'
import { blockDef } from '../define.js'

const quickCategorySchema = z.object({
  id: z.string().meta({ label: '分类 id' }),
  label: z.string().meta({ label: '分类名称', description: '如「订单消息」「账户通知」「活动福利」' }),
  icon: z.enum(['order', 'account', 'activity']).meta({ label: '图标类型' }),
  unread: z.number().int().min(0).default(0).meta({ label: '未读数量' }),
})

export const messageCenterHeaderProps = z.object({
  title: z.string().default('消息中心').meta({ label: '页面标题' }),
  markAllText: z.string().default('全部已读').meta({ label: '右侧已读按钮文案' }),
  noticeVisible: z.boolean().default(true).meta({ label: '是否显示开启通知提示条' }),
  noticeText: z.string().default('开启消息通知，及时获取订单配送信息').meta({ label: '通知提示文案' }),
  noticeActionText: z.string().default('去开启').meta({ label: '通知操作按钮文案' }),
  categories: z.array(quickCategorySchema).default([]).meta({ label: '三大快捷消息分类' }),
  tickerText: z.string().optional().meta({ label: '底部滚动辅助提示文案' }),
  allRead: z.boolean().default(false).meta({ label: '是否全部已读', description: '为 true 时隐藏分类未读角标' }),
})

const DEMO_CATEGORIES = [
  { id: 'order', label: '订单消息', icon: 'order' as const, unread: 1 },
  { id: 'account', label: '账户通知', icon: 'account' as const, unread: 3 },
  { id: 'activity', label: '活动福利', icon: 'activity' as const, unread: 9 },
]

export const messageCenterHeaderDef = blockDef({
  name: 'MessageCenterHeader',
  label: '消息中心头部与快捷分类',
  version: '1.0.0',
  status: 'draft',
  summary: '消息中心顶部导航（返回/标题/全部已读）、通知权限引导条与三大消息分类快捷卡片',
  source: 'packages/blocks/src/message-center-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:25349' },
  props: messageCenterHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'markAllRead', label: '点击全部已读' },
    { name: 'closeNotice', label: '关闭开启通知引导条' },
    { name: 'enableNotice', label: '点击去开启通知' },
    {
      name: 'categoryPress',
      label: '点击快捷消息分类',
      payload: z.object({ id: z.string().meta({ label: '分类 id' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认（含通知提示与未读角标）',
      props: {
        title: '消息中心',
        markAllText: '全部已读',
        noticeVisible: true,
        noticeText: '开启消息通知，及时获取订单配送信息',
        noticeActionText: '去开启',
        categories: DEMO_CATEGORIES,
        tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
        allRead: false,
      },
    },
    {
      // 多状态：不显示通知提示条（noticeVisible 取 false）
      name: 'no-notice',
      label: '无通知提示条',
      props: {
        title: '消息中心',
        markAllText: '全部已读',
        noticeVisible: false,
        categories: DEMO_CATEGORIES,
        tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
        allRead: false,
      },
    },
    {
      // 多状态：全部已读（allRead 取 true，不显示未读角标）
      name: 'all-read',
      label: '全部已读',
      props: {
        title: '消息中心',
        markAllText: '全部已读',
        noticeVisible: true,
        noticeText: '开启消息通知，及时获取订单配送信息',
        noticeActionText: '去开启',
        categories: DEMO_CATEGORIES,
        tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
        allRead: true,
      },
    },
    {
      // 空态：没有消息分类（`categories` 允许为空数组）
      name: 'no-categories',
      label: '无消息分类（空态）',
      props: {
        title: '消息中心',
        markAllText: '全部已读',
        noticeVisible: true,
        noticeText: '开启消息通知，及时获取订单配送信息',
        noticeActionText: '去开启',
        categories: [],
        tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
        allRead: false,
      },
    },
  ],
})

export default messageCenterHeaderDef
