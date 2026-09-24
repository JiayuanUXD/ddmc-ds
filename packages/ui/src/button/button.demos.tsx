import type { ReactNode } from 'react'
import { Icon } from '../icon/Icon.js'
import { Button } from './Button.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

export const demos: Demo[] = [
  {
    name: 'primary-large',
    label: '主要·大（默认）',
    render: () => <Button>确认</Button>,
  },
  {
    name: 'primary-xlarge-fullwidth',
    label: '主要·超大·撑满（底部固定操作栏）',
    render: () => (
      <div style={{ width: 320 }}>
        <Button size="xlarge" fullWidth>
          去结算
        </Button>
      </div>
    ),
  },
  {
    name: 'secondary-large',
    label: '次要·大（弹窗取消）',
    render: () => <Button variant="secondary">取消</Button>,
  },
  {
    name: 'with-icons',
    label: '带左右图标',
    render: () => (
      <Button size="medium" iconLeft={<Icon name="Cart" />} iconRight={<Icon name="Right 2" />}>
        购物车
      </Button>
    ),
  },
  {
    name: 'icon-only',
    label: '纯图标按钮（不传文案）',
    render: () => <Button size="large" iconLeft={<Icon name="Share" />} />,
  },
  {
    name: 'disabled',
    label: '禁用态',
    render: () => (
      <Button size="xlarge" fullWidth disabled>
        去结算
      </Button>
    ),
  },
]
