import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { productWaterfallBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认双列瀑布流',
    render: () =>
      productWaterfallBlock.render(
        {
          products: [
            {
              id: '1',
              title: '叮咚自产 鲜嫩茼蒿 300g',
              price: '5.90',
              unit: '/把',
              benefitPoint: '叮咚基地｜当日采摘',
              image: placeholderImage('茼蒿', '#10B981', 300, 300),
              mktTags: [{ type: '绿色底', text: '今日达' }],
            },
            {
              id: '2',
              title: '乳山 鲜活带壳生蚝 6只',
              price: '29.90',
              unit: '/盒',
              benefitPoint: '乳山产地｜全批次检测',
              image: placeholderImage('生蚝', '#3B82F6', 300, 300),
              mktTags: [{ type: '近N天低价', text: '近14天低价' }],
            },
          ],
        },
        demoBlockContext('product-waterfall-demo'),
      ),
  },
]
