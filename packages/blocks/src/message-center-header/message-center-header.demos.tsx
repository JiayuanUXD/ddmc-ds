import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { messageCenterHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（含通知提示与未读角标）',
    render: () =>
      messageCenterHeaderBlock.render(
        messageCenterHeaderBlock.props.parse({
          title: '消息中心',
          markAllText: '全部已读',
          noticeVisible: true,
          noticeText: '开启消息通知，及时获取订单配送信息',
          noticeActionText: '去开启',
          categories: [
            { id: 'order', label: '订单消息', icon: 'order', unread: 1 },
            { id: 'account', label: '账户通知', icon: 'account', unread: 3 },
            { id: 'activity', label: '活动福利', icon: 'activity', unread: 9 },
          ],
          tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
          allRead: false,
        }),
        demoBlockContext('message-center-header-demo-default'),
      ),
  },
  {
    // 多状态：不显示通知提示条（noticeVisible 取 false）
    name: 'no-notice',
    label: '无通知提示条',
    render: () =>
      messageCenterHeaderBlock.render(
        messageCenterHeaderBlock.props.parse({
          title: '消息中心',
          markAllText: '全部已读',
          noticeVisible: false,
          categories: [
            { id: 'order', label: '订单消息', icon: 'order', unread: 1 },
            { id: 'account', label: '账户通知', icon: 'account', unread: 3 },
            { id: 'activity', label: '活动福利', icon: 'activity', unread: 9 },
          ],
          tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
          allRead: false,
        }),
        demoBlockContext('message-center-header-demo-no-notice'),
      ),
  },
  {
    // 多状态：全部已读（allRead 取 true，不显示未读角标）
    name: 'all-read',
    label: '全部已读',
    render: () =>
      messageCenterHeaderBlock.render(
        messageCenterHeaderBlock.props.parse({
          title: '消息中心',
          markAllText: '全部已读',
          noticeVisible: true,
          noticeText: '开启消息通知，及时获取订单配送信息',
          noticeActionText: '去开启',
          categories: [
            { id: 'order', label: '订单消息', icon: 'order', unread: 1 },
            { id: 'account', label: '账户通知', icon: 'account', unread: 3 },
            { id: 'activity', label: '活动福利', icon: 'activity', unread: 9 },
          ],
          tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
          allRead: true,
        }),
        demoBlockContext('message-center-header-demo-all-read'),
      ),
  },
  {
    // 空态：没有消息分类（`categories` 允许为空数组）
    name: 'no-categories',
    label: '无消息分类（空态）',
    render: () =>
      messageCenterHeaderBlock.render(
        messageCenterHeaderBlock.props.parse({
          title: '消息中心',
          markAllText: '全部已读',
          noticeVisible: true,
          noticeText: '开启消息通知，及时获取订单配送信息',
          noticeActionText: '去开启',
          categories: [],
          tickerText: '滚动辅助展示订单、账户、优惠无法一级透出的...',
          allRead: false,
        }),
        demoBlockContext('message-center-header-demo-no-categories'),
      ),
  },
]
