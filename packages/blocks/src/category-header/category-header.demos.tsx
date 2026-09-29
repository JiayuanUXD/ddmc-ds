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
]
