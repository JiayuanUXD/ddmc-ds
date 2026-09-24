import type { ReactNode } from 'react'
import { Tag } from './Tag.js'

export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

export const demos: Demo[] = [
  {
    name: 'basic',
    label: '基本·各颜色（默认，尺寸 24）',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag color="green">自营</Tag>
        <Tag color="red">缺货</Tag>
        <Tag color="blue">预售</Tag>
        <Tag color="neutral">产地</Tag>
      </div>
    ),
  },
  {
    name: 'variants',
    label: '四种类型对比（颜色统一为绿色）',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag variant="basic">基本</Tag>
        <Tag variant="solid">实心</Tag>
        <Tag variant="outline">空心实线</Tag>
        <Tag variant="dashed">空心虚线</Tag>
      </div>
    ),
  },
  {
    name: 'sizes',
    label: '四档尺寸',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag size="28">尺寸28</Tag>
        <Tag size="24">尺寸24</Tag>
        <Tag size="18">尺寸18</Tag>
        <Tag size="14">尺寸14</Tag>
      </div>
    ),
  },
  {
    name: 'pill',
    label: '胶囊形对比',
    render: () => (
      <div className="flex items-center gap-6">
        <Tag size="24">直角</Tag>
        <Tag size="24" pill>
          胶囊
        </Tag>
      </div>
    ),
  },
]
