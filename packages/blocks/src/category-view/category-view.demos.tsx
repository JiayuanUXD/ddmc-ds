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
              image: placeholderImage('茼蒿', 300, 300),
              benefitPoint: '新鲜采摘｜无农残认证',
              orderCount: '2.1万人已下单',
            },
            {
              id: 'p2',
              title: '大连鲜活生蚝 6颗/盒',
              price: '29.90',
              unit: '/盒',
              image: placeholderImage('生蚝', 300, 300),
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
  {
    // 空态：没有二级分类也没有商品（两项都允许为空数组）
    name: 'empty',
    label: '空分类视图（空态）',
    render: () => {
      const ctx = demoBlockContext('category-view-empty')
      return categoryViewBlock.render({ subCategories: [], subTags: [], products: [] }, ctx)
    },
  },
  {
    // 多状态：没有三级标签（`subTags` 允许为空数组），二级分类与商品取真实数据 `category.view`
    name: 'no-sub-tags',
    label: '无三级标签',
    render: () => {
      const ctx = demoBlockContext('category-view-no-sub-tags')
      return categoryViewBlock.render(
        {
          subCategories: [
            { id: 'rec', name: '推荐' },
            { id: 'fresh', name: '新品' },
            { id: 'live', name: '活鲜' },
            { id: 'crab', name: '虾蟹' },
            { id: 'shell', name: '贝类' },
            { id: 'fish', name: '鱼类' },
          ],
          subTags: [],
          products: [
            {
              id: 'c1',
              title: '上海崇明本地茼蒿 200g',
              price: '6.90',
              unit: '/份',
              image: placeholderImage('茼蒿', 300, 300),
              benefitPoint: '新鲜采摘｜无农残认证｜产地直发',
              orderCount: '2.1万人已下单',
            },
            {
              id: 'c2',
              title: '大连鲜活生蚝 6颗/盒',
              price: '29.90',
              originPrice: '35.00',
              unit: '/盒',
              image: placeholderImage('生蚝', 300, 300),
              benefitPoint: '野生捕捞｜鲜活直达｜高蛋白低脂',
              orderCount: '2.1万人已下单',
            },
          ],
        },
        ctx,
      )
    },
  },
  {
    // 多状态：真实数据 `category.view.subCategories` 的全部十个二级分类（default 只列了六个）
    name: 'many-sub-categories',
    label: '十个二级分类',
    render: () => {
      const ctx = demoBlockContext('category-view-many-sub-categories')
      return categoryViewBlock.render(
        {
          subCategories: [
            { id: 'rec', name: '推荐' },
            { id: 'fresh', name: '新品' },
            { id: 'live', name: '活鲜' },
            { id: 'crab', name: '虾蟹' },
            { id: 'shell', name: '贝类' },
            { id: 'fish', name: '鱼类' },
            { id: 'dry', name: '海产干货' },
            { id: 'cured', name: '腌制熏制' },
            { id: 'premium', name: '高端海鲜' },
            { id: 'sashimi', name: '刺身' },
          ],
          subTags: ['全部', '崇明好菜', '绿叶蔬菜', '根茎菌菇'],
          activeSubTag: '全部',
          products: [
            {
              id: 'c1',
              title: '上海崇明本地茼蒿 200g',
              price: '6.90',
              unit: '/份',
              image: placeholderImage('茼蒿', 300, 300),
              benefitPoint: '新鲜采摘｜无农残认证｜产地直发',
              orderCount: '2.1万人已下单',
            },
            {
              id: 'c3',
              title: '良芯匠人鲜嫩白馒头 4个装',
              price: '8.80',
              unit: '/袋',
              image: placeholderImage('白馒头', 300, 300),
              benefitPoint: '无添加｜松软可口｜现做现发',
              orderCount: '2.1万人已下单',
              star: true,
            },
          ],
        },
        ctx,
      )
    },
  },
]
