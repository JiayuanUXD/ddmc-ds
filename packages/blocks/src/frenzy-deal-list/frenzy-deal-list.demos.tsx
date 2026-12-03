import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { frenzyDealListBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      frenzyDealListBlock.render(
        frenzyDealListBlock.props.parse({
          activeTab: 'rec',
          tabs: [
            { key: 'rec', label: '推荐' },
            { key: 'fruit', label: '水果鲜花' },
            { key: 'veg', label: '蔬菜豆制品' },
            { key: 'meat', label: '肉禽蛋' },
            { key: 'seafood', label: '水产海鲜' },
          ],
          deals: [
            {
              id: 'fd-1',
              tab: 'fruit',
              image: placeholderImage('西梅', 220, 220),
              title: '智利西梅 约250g',
              sellingPoint: '放软更甜 | 汁水充足 | 饱满圆润',
              tags: ['销量飙升30%', '29万人已买', '98%+好评率'],
              discountLabel: '低至6.3折',
              price: '11.8',
              unit: '/盒',
              originPrice: '13.8',
            },
            {
              id: 'fd-2',
              tab: 'veg',
              image: placeholderImage('沙拉', 220, 220),
              title: '有机脆嫩轻食沙拉菜 200g',
              sellingPoint: '当日鲜采 | 开袋即食 | 爽口清甜',
              tags: ['满3件8折', '销量飙升30%'],
              discountLabel: '低至6.3折',
              price: '11.8',
              unit: '/盒',
              originPrice: '13.8',
            },
          ],
        }),
        demoBlockContext('frenzy-deal-list-default'),
      ),
  },
]
