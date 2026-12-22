import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { supermarketHeaderBlock } from './index.js'

const categories = [
  { id: 'recommend', name: '推荐', subCategories: ['全部', '当季尝鲜', '回购榜'] },
  { id: 'drinks', name: '饮品', subCategories: ['全部', '果汁饮料', '精酿/啤酒', '茶饮料', '碳酸饮料', '果酒/预调酒'] },
  { id: 'snacks', name: '零食', subCategories: ['全部', '坚果炒货', '膨化食品'] },
  { id: 'instant', name: '速食', subCategories: ['全部', '方便面', '自热锅'] },
  { id: 'care', name: '洗护', subCategories: ['全部'] },
  { id: 'paper', name: '纸品', subCategories: ['全部'] },
]

export const demos: Demo[] = [
  {
    name: 'expanded',
    label: '展开（浮在头图上）',
    render: () =>
      supermarketHeaderBlock.render(
        {
          title: '叮咚超市',
          subtitle: '生活好物，一站到家',
          categories,
          activeCategory: 'recommend',
          pinned: false,
        },
        demoBlockContext('supermarket-header-demo-expanded'),
      ),
  },
  {
    name: 'pinned',
    label: '吸顶（带两级分类）',
    render: () =>
      supermarketHeaderBlock.render(
        {
          title: '叮咚超市',
          subtitle: '生活好物，一站到家',
          categories,
          activeCategory: 'drinks',
          activeSubCategory: '全部',
          pinned: true,
        },
        demoBlockContext('supermarket-header-demo-pinned'),
      ),
  },
]
