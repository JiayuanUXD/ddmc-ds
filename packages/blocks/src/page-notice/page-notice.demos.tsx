import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { pageNoticeBlock } from './index.js'

// 接手 T12：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（白色、可关闭，25720:188906）',
    render: () =>
      pageNoticeBlock.render(
        pageNoticeBlock.props.parse({ type: 'white', iconName: 'Notice', text: '开启消息通知，及时获取订单配送信息' }),
        demoBlockContext('page-notice-demo-default'),
      ),
  },
  {
    name: 'white-neutral-close-first',
    label: '订单详情帧（白色、左关闭右按钮，25708:176002）',
    render: () =>
      pageNoticeBlock.render(
        pageNoticeBlock.props.parse({ type: 'white-neutral', layout: 'close-first', text: '开启消息通知，及时获取订单配送信息', actionText: '去开启' }),
        demoBlockContext('page-notice-demo-white-neutral-close-first'),
      ),
  },
  {
    name: 'with-action',
    label: '带按钮（ui NoticeBar green-card 类型）',
    render: () =>
      pageNoticeBlock.render(
        pageNoticeBlock.props.parse({ type: 'green-card', text: '剩28天到期，续费平均省1728元/年', actionText: '去续费' }),
        demoBlockContext('page-notice-demo-with-action'),
      ),
  },
]
