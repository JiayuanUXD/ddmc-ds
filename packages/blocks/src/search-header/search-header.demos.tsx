import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchHeaderBlock } from './index.js'
export const demos: Demo[] = [
  {
    name: 'discovery',
    label: '搜索发现头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({ view: 'discovery', sort: { key: 'relevance', order: 'default' } }),
        demoBlockContext('search-header-discovery'),
      ),
  },
  {
    name: 'results',
    label: '搜索结果头部',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-results'),
      ),
  },
  {
    name: 'mixed',
    label: '带快筛和活动',
    render: () =>
      searchHeaderBlock.render(
        searchHeaderBlock.props.parse({
          view: 'mixed',
          keyword: '酸奶',
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-header-mixed'),
      ),
  },
]
