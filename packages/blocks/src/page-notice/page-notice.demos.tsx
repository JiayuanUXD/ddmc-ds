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
  // 空态不适用：`visible=false` 时楼层直接不渲染任何内容（见 index.tsx），没有可截图的画面，未补
  {
    // 多状态：important 类型（不可关闭），补齐现有示例没覆盖的两种 type
    name: 'important',
    label: '重要通知（important 类型，不可关闭）',
    render: () =>
      pageNoticeBlock.render(
        pageNoticeBlock.props.parse({ type: 'important', iconName: 'Notice', text: '开启消息通知，及时获取订单配送信息', closable: false }),
        demoBlockContext('page-notice-demo-important'),
      ),
  },
  {
    // 多状态：general 类型（默认深色底），文案取 ui NoticeBar 契约里 general 变体的原文
    name: 'general',
    label: '一般通知（general 类型）',
    render: () =>
      pageNoticeBlock.render(
        pageNoticeBlock.props.parse({ type: 'general', text: '12:06前您可在「我的订单」中追加商品' }),
        demoBlockContext('page-notice-demo-general'),
      ),
  },
  {
    // 异常：文案超出宽度时停顿滚动（文案取 ui NoticeBar 契约里 marquee 变体的原文）
    name: 'marquee',
    label: '长文案滚动（异常）',
    render: () =>
      pageNoticeBlock.render(
        pageNoticeBlock.props.parse({
          type: 'white',
          iconName: 'Notice',
          text: '12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看',
        }),
        demoBlockContext('page-notice-demo-marquee'),
      ),
  },
]
