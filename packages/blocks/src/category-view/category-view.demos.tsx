import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { categoryViewBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '标准分类主视图',
    render: () => {
      const ctx = demoBlockContext('category-view-demo')
      return categoryViewBlock.render(
        {
          activeSubCategoryId: 'fresh',
          subCategories: [
            { id: 'rec', name: '推荐' },
            { id: 'fresh', name: '新品' },
            { id: 'live', name: '活鲜' },
            { id: 'crab', name: '虾蟹' },
            { id: 'shell', name: '贝类' },
            { id: 'fish', name: '鱼类' },
          ],
          subTags: ['全部', '崇明好菜', '绿叶蔬菜', '根茎菌菇'],
          activeSubTag: '全部',
          sort: 'default',
          products: [
            {
              id: 'p1',
              title: '上海崇明本地茼蒿 200g',
              price: '6.90',
              unit: '/份',
              image: placeholderImage('茼蒿', '#10B981', 300, 300),
              benefitPoint: '新鲜采摘｜无农残认证',
              orderCount: '2.1万人已下单',
            },
            {
              id: 'p2',
              title: '大连鲜活生蚝 6颗/盒',
              price: '29.90',
              unit: '/盒',
              image: placeholderImage('生蚝', '#3B82F6', 300, 300),
              benefitPoint: '鲜活直达｜高蛋白低脂',
              originPrice: '35.00',
              star: true,
            },
          ],
        },
        ctx,
      )
    },
  },
]
