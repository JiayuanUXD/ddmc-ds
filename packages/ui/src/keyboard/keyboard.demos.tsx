import type { Demo } from '../contract/index.js'
import { Keyboard } from './Keyboard.js'

export const demos: Demo[] = [
  {
    name: 'upper',
    label: '字母大写（默认）',
    render: () => <Keyboard mode="upper" />,
  },
  {
    name: 'lower',
    label: '字母小写',
    render: () => <Keyboard mode="lower" />,
  },
  {
    name: 'symbol',
    label: '数字/符号',
    render: () => <Keyboard mode="symbol" />,
  },
]
