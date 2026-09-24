import type { ReactNode } from 'react'
import { Squircle } from './Squircle.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

export const demos: Demo[] = [
  {
    name: 'basic',
    label: '基础用法（card 圆角）',
    render: () => <Squircle radius="card" className="h-72 w-72 bg-brand" />,
  },
  {
    name: 'radius-steps',
    label: '不同圆角阶梯',
    render: () => (
      <div className="flex items-center gap-16">
        <Squircle radius="8" className="h-44 w-44 bg-brand-subtle" />
        <Squircle radius="16" className="h-44 w-44 bg-brand-subtle" />
        <Squircle radius="24" className="h-44 w-44 bg-brand-subtle" />
      </div>
    ),
  },
  {
    name: 'full',
    label: 'radius="full"：退化为圆形 / 胶囊',
    render: () => (
      <div className="flex items-center gap-16">
        <Squircle radius="full" className="h-44 w-44 bg-status-info" />
        <Squircle radius="full" className="h-44 w-72 bg-status-info" />
      </div>
    ),
  },
  {
    name: 'smoothing',
    label: '不同平滑度对比（0 = 普通圆角，1 = 最平滑）',
    render: () => (
      <div className="flex items-center gap-16">
        <Squircle radius="16" smoothing={0} className="h-44 w-44 bg-status-warning" />
        <Squircle radius="16" smoothing={0.6} className="h-44 w-44 bg-status-warning" />
        <Squircle radius="16" smoothing={1} className="h-44 w-44 bg-status-warning" />
      </div>
    ),
  },
  {
    name: 'with-content',
    label: '包裹子内容（如商品图占位）',
    render: () => (
      <Squircle radius="card" className="flex h-72 w-72 items-center justify-center bg-page">
        <span className="type-standard-12 text-secondary">图片</span>
      </Squircle>
    ),
  },
]
