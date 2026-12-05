import type { Demo } from '@ddmc-ds/ui'

import { searchTemplate } from './index.js'
export const demos: Demo[] = [
  {
    name: 'default',
    label: '搜索页骨架',
    render: () =>
      searchTemplate.render(
        { statusBarDensity: 'compact' },
        {
          header: <div className="p-9 type-header-14">搜索</div>,
          content: <div className="p-16 type-standard-14 text-secondary">搜索内容区</div>,
        },
        {},
      ),
  },
  {
    // 多状态：默认密度状态栏（`statusBarDensity` 枚举的另一取值）
    name: 'default-density',
    label: '默认密度状态栏',
    render: () =>
      searchTemplate.render(
        { statusBarDensity: 'default' },
        {
          header: <div className="p-9 type-header-14">搜索</div>,
          content: <div className="p-16 type-standard-14 text-secondary">搜索内容区</div>,
        },
        {},
      ),
  },
]
