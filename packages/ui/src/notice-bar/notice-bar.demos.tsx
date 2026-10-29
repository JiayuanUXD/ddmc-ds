import type { Demo } from '../contract/index.js'
import { NoticeBar } from './NoticeBar.js'

export const demos: Demo[] = [
  {
    name: 'general',
    label: '一般（默认，深色底）',
    render: () => <NoticeBar text="12:06前您可在「我的订单」中追加商品" onClose={() => {}} />,
  },
  {
    name: 'general-icon',
    label: '一般 + 图标',
    render: () => <NoticeBar text="您有新的系统消息" iconName="Notice" onClose={() => {}} />,
  },
  {
    name: 'important',
    label: '重要 + 图标（不可关闭）',
    render: () => <NoticeBar type="important" text="请在截止时间前完成支付" iconName="Notice" closable={false} />,
  },
  {
    name: 'green-card',
    label: '绿卡续费（CTA + 可关闭）',
    render: () => <NoticeBar type="green-card" text="剩28天到期，续费平均省1728元/年" actionText="去续费" onActionPress={() => {}} onClose={() => {}} />,
  },
  {
    name: 'white',
    label: '白色（提单页，Figma 10139:52293）',
    render: () => <NoticeBar type="white" iconName="Notice" text="开启消息通知，及时获取订单配送信息" onClose={() => {}} />,
  },
  {
    name: 'white-neutral-close-first',
    label: '白色·左关闭右按钮（订单详情，Figma 10079:54927）',
    render: () => <NoticeBar type="white-neutral" layout="close-first" text="开启消息通知，及时获取订单配送信息" actionText="去开启" onActionPress={() => {}} onClose={() => {}} />,
  },
  {
    name: 'marquee',
    label: '文案过长时自动滚动',
    render: () => <NoticeBar text="12:06前您可在「我的订单」中追加商品，满 99 元免运费，更多优惠活动请前往活动页查看" onClose={() => {}} />,
  },
  {
    name: 'no-callbacks',
    label: '无回调（mockup：CTA 与关闭均不可交互）',
    render: () => <NoticeBar type="green-card" text="示例：没有 onActionPress/onClose 时不可交互" actionText="去续费" closable />,
  },
]
