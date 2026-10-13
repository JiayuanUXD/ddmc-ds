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
  {
    // 普通页面的默认用法（rules.md）：不传 mode，跟随页面主题——浅色页面黑条、暗黑模式白条。衬底是页面底，同样跟着主题（组件暗黑模式整体评审 Minor 8）。
    // 放在数组末尾，不改变已有示例的下标（第一个示例是总览缩略图的来源）。
    name: 'follow-theme',
    label: '跟随页面主题（不传 mode，默认用法）',
    render: () => (
      <div className="bg-page">
        <HomeIndicator />
      </div>
    ),
  },
]
