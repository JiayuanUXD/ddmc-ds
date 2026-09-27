import type { Demo } from '../contract/index.js'
import { Switch } from './Switch.js'

export const demos: Demo[] = [
  {
    name: 'on',
    label: '大·开',
    render: () => <Switch defaultChecked aria-label="示例开关" onChange={() => {}} />,
  },
  {
    name: 'off',
    label: '大·关',
    render: () => <Switch aria-label="示例开关" onChange={() => {}} />,
  },
  {
    name: 'disabled-on',
    label: '大·禁用·开',
    render: () => <Switch defaultChecked disabled aria-label="示例开关" />,
  },
  {
    name: 'disabled-off',
    label: '大·禁用·关',
    render: () => <Switch disabled aria-label="示例开关" />,
  },
  {
    name: 'medium-on',
    label: '中·开',
    render: () => <Switch size="medium" defaultChecked aria-label="示例开关" onChange={() => {}} />,
  },
  {
    name: 'medium-off',
    label: '中·关',
    render: () => <Switch size="medium" aria-label="示例开关" onChange={() => {}} />,
  },
  {
    name: 'small-on',
    label: '小·开',
    render: () => <Switch size="small" defaultChecked aria-label="示例开关" onChange={() => {}} />,
  },
  {
    name: 'small-off',
    label: '小·关',
    render: () => <Switch size="small" aria-label="示例开关" onChange={() => {}} />,
  },
]
