import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { supermarketFeedBlock } from './index.js'

const chips = { id: 'p1', title: '叮咚定制三色果蔬虾片50g', price: '38.76', unit: '/份', mktTags: [], image: placeholderImage('虾片', 300, 300) }
const peanuts = { id: 'p2', title: '叮咚V5咸干花生仁 180g', price: '12.80', unit: '/份', mktTags: [], image: placeholderImage('花生仁', 300, 300) }

export const demos: Demo[] = [
  {
    name: 'default',
    label: '海报加商品',
    render: () =>
      supermarketFeedBlock.render(
        {
          activeCategory: 'recommend',
          groups: [
            {
              categoryId: 'recommend',
              poster: { image: placeholderImage('活动海报', 364, 546), label: '燕麦早餐奶活动' },
              products: [{ ...chips, isNew: true, star: true }, peanuts],
            },
          ],
        },
        demoBlockContext('supermarket-feed-demo-default'),
      ),
  },
  {
    name: 'out-of-stock',
    label: '缺货（异常）',
    render: () =>
      supermarketFeedBlock.render(
        {
          activeCategory: 'snacks',
          groups: [{ categoryId: 'snacks', products: [{ ...peanuts, outOfStock: true }, chips] }],
        },
        demoBlockContext('supermarket-feed-demo-out-of-stock'),
      ),
  },
  {
    name: 'empty',
    label: '分类暂无商品（空态）',
    render: () =>
      supermarketFeedBlock.render(
        {
          activeCategory: 'wine',
          groups: [{ categoryId: 'recommend', products: [] }],
        },
        demoBlockContext('supermarket-feed-demo-empty'),
      ),
  },
]
