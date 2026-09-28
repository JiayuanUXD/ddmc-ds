import { useState } from 'react'
import type { Demo } from '../contract/index.js'
import { Input } from './Input.js'

function ControlledDemo() {
  const [value, setValue] = useState('有机鸡蛋')
  return <Input value={value} onChange={({ value }) => setValue(value)} aria-label="搜索" />
}

export const demos: Demo[] = [
  {
    name: 'text',
    label: '矩形样式（默认，Figma「备注」屏参考）',
    render: () => <Input type="text" placeholder="请输入门牌号" aria-label="门牌号" onChange={() => {}} />,
  },
  {
    name: 'search',
    label: '白色圆角样式（ddds 搜索栏参考）',
    render: () => (
      <div className="bg-brand-pressed p-9">
        <Input type="search" placeholder="搜索商品" aria-label="搜索" onChange={() => {}} />
      </div>
    ),
  },
  {
    name: 'with-value',
    label: '有值（清除按钮可见）',
    render: () => <Input defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />,
  },
  {
    name: 'disabled',
    label: '禁用',
    render: () => <Input disabled defaultValue="有机鸡蛋" aria-label="搜索" onChange={() => {}} />,
  },
  {
    name: 'controlled',
    label: '受控用法（外部 state 驱动）',
    render: () => <ControlledDemo />,
  },
]
