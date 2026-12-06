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
  {
    // 空态：没有分类（`categories` 允许为空数组）
    name: 'empty',
    label: '无分类（空态）',
    render: () =>
      promoGatherHeaderBlock.render(
        promoGatherHeaderBlock.props.parse({ categories: [] }),
        demoBlockContext('promo-gather-header-empty'),
      ),
  },
  {
    // 多状态：按价格排序（`activeSort` 枚举取值之一）
    name: 'sorted-by-price',
    label: '按价格排序',
    render: () =>
      promoGatherHeaderBlock.render(
        promoGatherHeaderBlock.props.parse({
          promoTag: '满折',
          promoText: '满3件立享8折，还差1件',
          activeCategoryId: 'all',
          activeSort: 'price',
          categories: [
            { id: 'all', label: '全部' },
            { id: 'dairy', label: '乳品烘焙' },
            { id: 'frozen', label: '冻品面点' },
          ],
        }),
        demoBlockContext('promo-gather-header-sorted-by-price'),
      ),
  },
  {
    // 多状态：带购物车角标（真实页面 `full-discount` 的 `cartBadge` 绑定 `cartCount` 变量）
    name: 'with-cart-badge',
    label: '带购物车角标',
    render: () =>
      promoGatherHeaderBlock.render(
        promoGatherHeaderBlock.props.parse({
          cartBadge: { count: 3 },
          promoTag: '满折',
          promoText: '满3件立享8折，还差1件',
          activeCategoryId: 'all',
          categories: [
            { id: 'all', label: '全部' },
            { id: 'dairy', label: '乳品烘焙' },
          ],
        }),
        demoBlockContext('promo-gather-header-with-cart-badge'),
      ),
  },
]
