import type { Demo } from '../contract/index.js'
import { StatusBar } from './StatusBar.js'

export const demos: Demo[] = [
  {name:'compact',label:'搜索紧凑44px',render:()=> <StatusBar density="compact" theme="dark"/>},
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
  {
    // 与契约的 light/dark 两个变体同名（上面的 light-on-dark-bg/dark-on-light-bg 是更完整的
    // "配深色/浅色背景演示" 示例，这两个是变体本身独立的最小示例）。放在数组末尾，不改变已有示例的
    // 下标（原因见 tag.demos.tsx 同一处注释）。
    name: 'light',
    label: '浅色主题（深色背景，默认）',
    render: () => (
      <div className="bg-brand-pressed">
        <StatusBar theme="light" />
      </div>
    ),
  },
  {
    name: 'dark',
    label: '深色主题（白色背景）',
    render: () => (
      <div className="bg-card">
        <StatusBar theme="dark" />
      </div>
    ),
  },
]
