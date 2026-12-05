import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { categoryHeaderBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '标准分类头部',
    render: () => {
      const ctx = demoBlockContext('category-header-demo')
      return categoryHeaderBlock.render(
        {
          searchPlaceholder: '请输入商品名称',
          selectedId: 'seafood',
          categories: [
            { id: 'veg', label: '蔬菜豆制品' },
            { id: 'meat', label: '肉禽蛋' },
            { id: 'seafood', label: '水产海鲜' },
            { id: 'fruit', label: '水果鲜花' },
            { id: 'dairy', label: '乳品烘焙' },
            { id: 'cooked', label: '熟食卤味' },
          ],
        },
        ctx,
      )
    },
  },
  {
    // 空态：没有分类（`categories` 允许为空数组）
    name: 'empty',
    label: '空分类列表（空态）',
    render: () => {
      const ctx = demoBlockContext('category-header-empty')
      return categoryHeaderBlock.render(
        categoryHeaderBlock.props.parse({ searchPlaceholder: '请输入商品名称', categories: [] }),
        ctx,
      )
    },
  },
  {
    // 边界：只有一个分类（真实数据 `category.header.categories` 的第一项）
    name: 'single-category',
    label: '单个分类',
    render: () => {
      const ctx = demoBlockContext('category-header-single-category')
      return categoryHeaderBlock.render(
        {
          searchPlaceholder: '请输入商品名称',
          selectedId: 'veg',
          categories: [{ id: 'veg', label: '蔬菜豆制品' }],
        },
        ctx,
      )
    },
  },
  {
    // 多状态：真实数据 `category.header.categories` 的全部十二个分类，选中「火锅到家」
    name: 'all-categories',
    label: '全部十二个分类',
    render: () => {
      const ctx = demoBlockContext('category-header-all-categories')
      return categoryHeaderBlock.render(
        {
          searchPlaceholder: '请输入商品名称',
          selectedId: 'hotpot',
          categories: [
            { id: 'veg', label: '蔬菜豆制品' },
            { id: 'meat', label: '肉禽蛋' },
            { id: 'seafood', label: '水产海鲜' },
            { id: 'fruit', label: '水果鲜花' },
            { id: 'dairy', label: '乳品烘焙' },
            { id: 'cooked', label: '熟食卤味' },
            { id: 'fast', label: '快手菜' },
            { id: 'frozen', label: '速食冻品' },
            { id: 'grain', label: '粮油调味' },
            { id: 'drinks', label: '酒水饮料' },
            { id: 'hotpot', label: '火锅到家' },
            { id: 'clean', label: '个护清洁' },
          ],
        },
        ctx,
      )
    },
  },
]
