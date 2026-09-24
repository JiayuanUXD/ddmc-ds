import type { Demo } from '../contract/index.js'
import { HomeIndicator } from './HomeIndicator.js'

export const demos: Demo[] = [
  {
    name: 'light-on-light-bg',
    label: 'light 模式（浅色页面，黑色横条）',
    render: () => (
      <div className="bg-page">
        <HomeIndicator mode="light" />
      </div>
    ),
  },
  {
    name: 'dark-on-dark-bg',
    label: 'dark 模式（深色页面，白色横条）',
    render: () => (
      <div className="bg-brand-pressed">
        <HomeIndicator mode="dark" />
      </div>
    ),
  },
]
