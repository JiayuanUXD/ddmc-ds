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
]
