import type { Demo } from '../contract/index.js'
import { HomeIndicator } from './HomeIndicator.js'

export const demos: Demo[] = [
  {
    name: 'light-on-light-bg',
    label: 'light 模式（浅色页面，黑色横条）',
    render: () => (
      // 示例表示「浅色页面上的黑横条」：衬底写 data-theme="light"，暗黑模式下这一块仍是浅色页面（mode="light" 是页面主动指定，横条不随主题变；D4 评审 Minor 4）
      <div data-theme="light" className="bg-page">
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
  {
    // 与契约的 light/dark 两个变体同名，理由同 status-bar.demos.tsx。放在数组末尾，不改变已有
    // 示例的下标（原因见 tag.demos.tsx 同一处注释）。
    name: 'light',
    label: '浅色页面（黑色横条）',
    render: () => (
      // 示例表示「浅色页面上的黑横条」：衬底写 data-theme="light"，暗黑模式下这一块仍是浅色页面（mode="light" 是页面主动指定，横条不随主题变；D4 评审 Minor 4）
      <div data-theme="light" className="bg-page">
        <HomeIndicator mode="light" />
      </div>
    ),
  },
  {
    name: 'dark',
    label: '深色页面（白色横条）',
    render: () => (
      <div className="bg-brand-pressed">
        <HomeIndicator mode="dark" />
      </div>
    ),
  },
]
