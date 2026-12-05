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
  {
    // 空态：没有筛选项（`filters` 允许为空数组）
    name: 'empty',
    label: '空筛选栏（空态）',
    render: () =>
      reviewFilterHeaderBlock.render(
        reviewFilterHeaderBlock.props.parse({ title: '商品评价', activeFilter: 'all', filters: [] }),
        demoBlockContext('review-filter-header-empty'),
      ),
  },
  {
    // 边界：只有一个筛选项（真实数据 `product-reviews.filters` 的第一项）
    name: 'single-filter',
    label: '单个筛选项',
    render: () =>
      reviewFilterHeaderBlock.render(
        reviewFilterHeaderBlock.props.parse({ title: '商品评价', activeFilter: 'all', filters: [{ id: 'all', label: '综合' }] }),
        demoBlockContext('review-filter-header-single-filter'),
      ),
  },
  {
    // 多状态：只有带数量的标签筛选（真实数据 `product-reviews.filters` 里带 count 的四项）
    name: 'with-counts',
    label: '仅带数量的标签筛选',
    render: () =>
      reviewFilterHeaderBlock.render(
        reviewFilterHeaderBlock.props.parse({
          title: '商品评价',
          activeFilter: 'tasty',
          filters: [
            { id: 'tasty', label: '味道不错', count: '2' },
            { id: 'size', label: '大小适宜', count: '200' },
            { id: 'clean', label: '干净整洁', count: '5000+' },
            { id: 'flavor', label: '口味满意', count: '20' },
          ],
        }),
        demoBlockContext('review-filter-header-with-counts'),
      ),
  },
]
