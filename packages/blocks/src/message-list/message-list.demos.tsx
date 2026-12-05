import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { messageListBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（6 个消息频道）',
    render: () =>
      messageListBlock.render(
        messageListBlock.props.parse({
          items: [
            { id: 'subscribe', title: '订阅消息', preview: '宝妈严选上新啦~', time: '2022-6-22 09:30', unread: 20, channel: 'subscribe' },
            { id: 'reminder', title: '提醒消息', preview: '您关注的【家庭乐享套餐】有豆制豆制品组到...', time: '2022-6-22 08:30', unread: 12, channel: 'reminder' },
            { id: 'farm', title: '叮咚农场', preview: '叮咚~最高水滴量限时发放~！', time: '2022-6-22 06:30', unread: 2, channel: 'farm' },
            { id: 'rider', title: '骑手消息', preview: '丁晓咚：叮咚买菜已经帮您放在门口，请尽快...', time: '2022-6-21 20:30', unread: 99, channel: 'rider' },
            { id: 'service', title: '客服消息', preview: '您的最新客服消息是如下内容：', time: '2022-6-21 10:30', unread: 3, channel: 'service' },
            { id: 'notice', title: '重要通知', preview: '关站通知', time: '2022-6-21 09:30', unread: 1, channel: 'notice' },
          ],
          allRead: false,
        }),
        demoBlockContext('message-list-demo-default'),
      ),
  },
  {
    // 空态：没有消息（`items` 允许为空数组）
    name: 'empty',
    label: '空消息列表（空态）',
    render: () =>
      messageListBlock.render(messageListBlock.props.parse({ items: [], allRead: false }), demoBlockContext('message-list-demo-empty')),
  },
  {
    // 多状态：全部已读（allRead 取 true，不显示未读角标）
    name: 'all-read',
    label: '全部已读',
    render: () =>
      messageListBlock.render(
        messageListBlock.props.parse({
          items: [
            { id: 'subscribe', title: '订阅消息', preview: '宝妈严选上新啦~', time: '2022-6-22 09:30', unread: 20, channel: 'subscribe' },
            { id: 'reminder', title: '提醒消息', preview: '您关注的【家庭乐享套餐】有豆制豆制品组到...', time: '2022-6-22 08:30', unread: 12, channel: 'reminder' },
            { id: 'farm', title: '叮咚农场', preview: '叮咚~最高水滴量限时发放~！', time: '2022-6-22 06:30', unread: 2, channel: 'farm' },
            { id: 'rider', title: '骑手消息', preview: '丁晓咚：叮咚买菜已经帮您放在门口，请尽快...', time: '2022-6-21 20:30', unread: 99, channel: 'rider' },
            { id: 'service', title: '客服消息', preview: '您的最新客服消息是如下内容：', time: '2022-6-21 10:30', unread: 3, channel: 'service' },
            { id: 'notice', title: '重要通知', preview: '关站通知', time: '2022-6-21 09:30', unread: 1, channel: 'notice' },
          ],
          allRead: true,
        }),
        demoBlockContext('message-list-demo-all-read'),
      ),
  },
  {
    // 边界：只有一个消息频道（真实数据 `message-center.items` 的第一项）
    name: 'single-item',
    label: '单个消息频道',
    render: () =>
      messageListBlock.render(
        messageListBlock.props.parse({
          items: [{ id: 'subscribe', title: '订阅消息', preview: '宝妈严选上新啦~', time: '2022-6-22 09:30', unread: 20, channel: 'subscribe' }],
          allRead: false,
        }),
        demoBlockContext('message-list-demo-single-item'),
      ),
  },
]
