import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { Toast } from './Toast.js'

export const demos: Demo[] = [
  {
    name: 'basic',
    label: '基础文字提示',
    render: () => (
      <DeviceProvider>
        <Toast visible content="已收藏" onClose={() => {}} />
      </DeviceProvider>
    ),
  },
]
