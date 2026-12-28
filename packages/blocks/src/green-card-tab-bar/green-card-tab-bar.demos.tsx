import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { greenCardTabBarBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（绿卡首页）',
    render: () =>
      greenCardTabBarBlock.render(
        greenCardTabBarBlock.props.parse({ activeTab: 'home', membership:'member' }),
        demoBlockContext('green-card-tab-bar-default'),
      ),
  },
  {
    // 多状态：绿卡价页签（`activeTab` 枚举取值之一）
    name: 'price',
    label: '绿卡价页签',
    render: () =>
      greenCardTabBarBlock.render(
        greenCardTabBarBlock.props.parse({ activeTab: 'price' }),
        demoBlockContext('green-card-tab-bar-price'),
      ),
  },
  {
    // 多状态：账单页签
    name: 'bill',
    label: '账单页签',
    render: () =>
      greenCardTabBarBlock.render(
        greenCardTabBarBlock.props.parse({ activeTab: 'bill' }),
        demoBlockContext('green-card-tab-bar-bill'),
      ),
  },
  {
    // 多状态：我的页签
    name: 'mine',
    label: '我的页签',
    render: () =>
      greenCardTabBarBlock.render(
        greenCardTabBarBlock.props.parse({ activeTab: 'mine' }),
        demoBlockContext('green-card-tab-bar-mine'),
      ),
  },
]
