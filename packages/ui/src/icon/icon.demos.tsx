import type { ReactNode } from 'react'
import { Icon } from './Icon.js'
import type { IconSize } from './Icon.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

const SIZES: IconSize[] = [12, 16, 24, 32]

export const demos: Demo[] = [
  {
    name: 'basic',
    label: '基础用法',
    render: () => (
      <div className="flex items-center gap-16">
        <Icon name="Cart" />
        <Icon name="Search" />
        <Icon name="Bell" />
        <Icon name="User" />
        <Icon name="Heart" />
      </div>
    ),
  },
  {
    name: 'sizes',
    label: '尺寸（12 / 16 / 24 / 32）',
    render: () => (
      <div className="flex items-end gap-16">
        {SIZES.map((size) => (
          <Icon key={size} name="Location" size={size} />
        ))}
      </div>
    ),
  },
  {
    name: 'colors',
    label: '颜色（通过 className 传入设计变量颜色工具类）',
    render: () => (
      <div className="flex items-center gap-16">
        <Icon name="Heart" className="icon-primary" />
        <Icon name="Heart" className="icon-secondary" />
        <Icon name="Heart" className="icon-brand" />
      </div>
    ),
  },
  {
    name: 'unknown-fallback',
    label: '未知图标的占位兜底',
    render: () => <Icon name={'__demo_unknown__' as never} size={24} />,
  },
]
