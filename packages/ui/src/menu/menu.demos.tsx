import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { Menu } from './Menu.js'

const ITEMS = [
  { key: 'share', label: '分享', icon: 'Share2' as const },
  { key: 'widget', label: '添加到小组件', icon: 'widget' as const },
  { key: 'rule', label: '规则', icon: 'Info circle' as const },
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（分享/添加到小组件/规则）',
    render: () => (
      <DeviceProvider>
        <Menu visible items={ITEMS} onSelect={() => {}} onClose={() => {}} />
      </DeviceProvider>
    ),
  },
]
