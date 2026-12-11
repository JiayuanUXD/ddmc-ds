import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { supermarketCategoriesBlock } from './index.js'

const items = ['推荐', '饮品', '美酒', '零食', '速食', '洗护', '纸品', '日用品', '有机', '低GI'].map((name, index) => ({
  id: `c${index + 1}`,
  name,
  image: placeholderImage(name, 144, 144),
}))

export const demos: Demo[] = [
  {
    name: 'default',
    label: '两排十个',
    render: () =>
      supermarketCategoriesBlock.render(
        {
          items,
          activeId: 'c1',
        },
        demoBlockContext('supermarket-categories-demo-default'),
      ),
  },
  {
    name: 'one-row',
    label: '一排五个',
    render: () =>
      supermarketCategoriesBlock.render(
        {
          items: items.slice(0, 5),
          activeId: 'c2',
        },
        demoBlockContext('supermarket-categories-demo-one-row'),
      ),
  },
]
