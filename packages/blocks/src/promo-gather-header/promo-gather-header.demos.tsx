import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { promoGatherHeaderBlock } from './index.js'

const CATS = [
  { id: 'all', label: '全部' },
  { id: 'dairy', label: '乳品烘焙' },
  { id: 'frozen', label: '冻品面点' },
  { id: 'oil', label: '粮油调味' },
  { id: 'tea', label: '围炉煮茶' },
  { id: 'winter', label: '冬日养生' },
  { id: 'drink', label: '酒水饮料' },
  { id: 'hotpot', label: '火锅到家' },
]

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认收起',
    render: () =>
      promoGatherHeaderBlock.render(
        promoGatherHeaderBlock.props.parse({
          cartBadge: { count: 10 },
          activeCategoryId: 'all',
          categoriesExpanded: false,
          categories: CATS,
        }),
        demoBlockContext('promo-gather-header-default'),
      ),
  },
  {
    name: 'expanded',
    label: '全部分类展开',
    render: () =>
      promoGatherHeaderBlock.render(
        promoGatherHeaderBlock.props.parse({
          cartBadge: { count: 10 },
          activeCategoryId: 'oil',
          categoriesExpanded: true,
          categories: CATS,
        }),
        demoBlockContext('promo-gather-header-expanded'),
      ),
  },
]
