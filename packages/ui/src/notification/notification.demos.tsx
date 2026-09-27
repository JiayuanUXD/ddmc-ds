import type { Demo } from '../contract/index.js'
import { Notification } from './Notification.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（最简，仅文案）',
    render: () => (
      <div className="bg-brand-pressed p-9">
        <Notification text="您的订单正在配送中" />
      </div>
    ),
  },
  {
    name: 'important-icon',
    label: '重要 + 图标',
    render: () => <Notification importance="important" leading="icon" iconName="Danger" text="支付失败，请重试" />,
  },
  {
    name: 'general-tag',
    label: '一般 + 标签（白色容器内）',
    render: () => <Notification importance="general" leading="tag" tagText="温馨提示" text="支持7天无理由退换货" />,
  },
  {
    name: 'important-tag',
    label: '重要 + 标签',
    render: () => <Notification importance="important" leading="tag" tagText="警示" text="库存不足，请尽快下单" />,
  },
  {
    name: 'closable',
    label: '一般 + 可关闭（白色容器内）',
    render: () => <Notification importance="general" text="活动即将结束" closable onClose={() => {}} />,
  },
  {
    name: 'no-callback',
    label: '无回调（mockup：关闭不可交互）',
    render: () => <Notification importance="general" text="示例：没有 onClose 时不可交互" closable />,
  },
]
