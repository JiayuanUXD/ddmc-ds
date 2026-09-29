import type { Demo } from '@ddmc-ds/ui'
import { ModuleTitle } from './ModuleTitle.js'

export const demos: Demo[] = [
  {
    name: 'today-frenzy',
    label: '今日疯抢',
    render: () => <ModuleTitle variant="today-frenzy" onPress={() => {}} />,
  },
]
