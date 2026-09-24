import type { Demo } from '../contract/index.js'
import { StatusBar } from './StatusBar.js'

export const demos: Demo[] = [
  {
    name: 'light-on-dark-bg',
    label: 'light 主题（深色背景）',
    render: () => (
      <div className="bg-brand-pressed">
        <StatusBar theme="light" />
      </div>
    ),
  },
  {
    name: 'dark-on-light-bg',
    label: 'dark 主题（白色背景）',
    render: () => (
      <div className="bg-card">
        <StatusBar theme="dark" />
      </div>
    ),
  },
]
