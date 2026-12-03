import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { greenCardTabBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（绿卡首页）',
    render: () =>
      greenCardTabBarBlock.render(
        greenCardTabBarBlock.props.parse({ activeTab: 'home' }),
        demoBlockContext('green-card-tab-bar-default'),
      ),
  },
]
