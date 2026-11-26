import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { searchContentBlock } from './index.js'
export const demos: Demo[] = [
  {
    name: 'discovery',
    label: '搜索发现',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          history: ['酸奶', '草莓'],
          discovery: ['小番茄', '黄金苹果'],
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-discovery'),
      ),
  },
  {
    name: 'suggestions',
    label: '搜索联想',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'suggestions',
          keyword: '酸奶',
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-suggestions'),
      ),
  },
  {
    name: 'results',
    label: '搜索结果',
    render: () =>
      searchContentBlock.render(
        searchContentBlock.props.parse({
          view: 'results',
          keyword: '酸奶',
          products: [],
          sort: { key: 'relevance', order: 'default' },
        }),
        demoBlockContext('search-content-results'),
      ),
  },
]
