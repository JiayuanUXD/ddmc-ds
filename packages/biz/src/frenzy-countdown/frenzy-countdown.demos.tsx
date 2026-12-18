import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyCountdown } from './FrenzyCountdown.js'
export const demos: Demo[] = [
  { name: 'default', label: '设计稿静态示例 04:45:26.4', render: () => <FrenzyCountdown remainingMilliseconds={17126400} /> },
  { name: 'expired', label: '到期归零', render: () => <FrenzyCountdown remainingMilliseconds={0} /> },
]
