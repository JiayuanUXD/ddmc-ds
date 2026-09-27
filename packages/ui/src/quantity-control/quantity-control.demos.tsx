import type { Demo } from '../contract/index.js'
import { QuantityControl } from './QuantityControl.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（数量 3）',
    render: () => <QuantityControl defaultValue={3} onChange={() => {}} />,
  },
  {
    name: 'min-reached',
    label: '已到最小值（减号禁用）',
    render: () => <QuantityControl defaultValue={1} min={1} onChange={() => {}} />,
  },
  {
    name: 'max-reached',
    label: '已到最大值（加号禁用，三位数不撑开宽度）',
    render: () => <QuantityControl defaultValue={999} max={999} onChange={() => {}} />,
  },
]
