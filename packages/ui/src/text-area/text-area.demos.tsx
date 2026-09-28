import { useState } from 'react'
import type { Demo } from '../contract/index.js'
import { TextArea } from './TextArea.js'

function ControlledDemo() {
  const [value, setValue] = useState('联系不上我时放家门口，到了不要敲门')
  return <TextArea showCount maxLength={50} value={value} onChange={({ value }) => setValue(value)} aria-label="备注" />
}

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（占位文字）',
    render: () => <TextArea placeholder="可以告诉我们您的特殊需求" aria-label="备注" onChange={() => {}} />,
  },
  {
    name: 'with-count',
    label: '字数统计（showCount+maxLength）',
    render: () => <TextArea showCount maxLength={50} defaultValue="联系不上我时放家门口，到了不要敲门" aria-label="备注" onChange={() => {}} />,
  },
  {
    name: 'disabled',
    label: '禁用',
    render: () => <TextArea disabled defaultValue="联系不上我时放家门口" aria-label="备注" onChange={() => {}} />,
  },
  {
    name: 'controlled',
    label: '受控用法（外部 state 驱动）',
    render: () => <ControlledDemo />,
  },
]
