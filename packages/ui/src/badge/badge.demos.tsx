import type { Demo } from '../contract/index.js'
import { Badge } from './Badge.js'

export const demos: Demo[] = [
  {
    name: 'count-large',
    label: '数字·大（如导航栏购物车角标）',
    render: () => <Badge type="count" size="large" count={5} />,
  },
  {
    name: 'count-small',
    label: '数字·小（如加购栏购物车角标）',
    render: () => <Badge type="count" size="small" count={5} />,
  },
  {
    name: 'count-overflow',
    label: '数字·超过上限（150 显示为 99+）',
    render: () => <Badge type="count" size="large" count={150} />,
  },
  {
    name: 'dot-large',
    label: '红点·大（搭配 24px 及以上图标）',
    render: () => <Badge type="dot" size="large" />,
  },
  {
    name: 'dot-small',
    label: '红点·小（搭配 18px 及以下图标）',
    render: () => <Badge type="dot" size="small" />,
  },
  {
    name: 'text-large',
    label: '文字·大（商品图片角落状态，如"上新啦"）',
    render: () => <Badge type="text" size="large" text="上新啦" />,
  },
  {
    name: 'text-small',
    label: '文字·小',
    render: () => <Badge type="text" size="small" text="上新啦" />,
  },
  {
    name: 'bordered',
    label: '描边（叠加在深色/彩色背景上时使用）',
    render: () => (
      <div className="inline-flex bg-brand-pressed p-9">
        <Badge type="count" size="large" count={3} bordered />
      </div>
    ),
  },
]
