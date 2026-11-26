import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { reviewFilterHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（综合）',
    render: () =>
      reviewFilterHeaderBlock.render(
        reviewFilterHeaderBlock.props.parse({
          title: '商品评价',
          activeFilter: 'all',
          filters: [
            { id: 'all', label: '综合' },
            { id: 'with-photo', label: '有图' },
            { id: 'latest', label: '最新' },
            { id: 'good', label: '好评' },
            { id: 'mine', label: '我的' },
            { id: 'tasty', label: '味道不错', count: '2' },
            { id: 'size', label: '大小适宜', count: '200' },
            { id: 'clean', label: '干净整洁', count: '5000+' },
            { id: 'flavor', label: '口味满意', count: '20' },
          ],
        }),
        demoBlockContext('review-filter-header-default'),
      ),
  },
]
