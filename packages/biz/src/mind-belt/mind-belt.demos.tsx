import type { Demo } from '@ddmc-ds/ui'
import { MindBelt } from './MindBelt.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（有机汇专区）',
    render: () => (
      <div style={{ width: 357 }}>
        <MindBelt label="有机汇" onPress={() => {}} />
      </div>
    ),
  },
]
