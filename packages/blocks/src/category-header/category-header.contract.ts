import { z } from 'zod'
import { blockDef } from '../define.js'

export const categoryItemSchema = z.object({
  id: z.string().meta({ label: '分类标识' }),
  label: z.string().meta({ label: '分类名称' }),
  icon: z.string().optional().meta({ label: '未选中图标 URL' }),
  selectedIcon: z.string().optional().meta({ label: '选中图标 URL' }),
})

export const categoryHeaderProps = z.object({
  searchPlaceholder: z.string().default('请输入商品名称').meta({ label: '搜索占位文案' }),
  categories: z.array(categoryItemSchema).meta({ label: '一级分类列表' }),
  selectedId: z.string().default('veg').meta({ label: '当前选中的分类 ID' }),
})

export const categorySelectPayload = z.object({
  id: z.string().meta({ label: '选中的分类 ID' }),
  label: z.string().meta({ label: '分类名称' }),
})

export const categoryHeaderDef = blockDef({
  name: 'CategoryHeader',
  label: '分类页头部',
  version: '1.0.0',
  status: 'draft',
  summary: '分类页顶部搜索栏与一级横向分类滑动导航',
  source: 'packages/blocks/src/category-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19364:84030' },
  props: categoryHeaderProps,
  slots: ['content'],
  events: [
    { name: 'categorySelect', label: '选择一级分类', payload: categorySelectPayload },
    { name: 'searchPress', label: '点击搜索' },
    { name: 'allPress', label: '点击全部' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '标准分类头部',
      props: {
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
    },
    {
      // 空态：没有分类（`categories` 允许为空数组）
      name: 'empty',
      label: '空分类列表（空态）',
      props: { searchPlaceholder: '请输入商品名称', categories: [] },
    },
    {
      // 边界：只有一个分类（真实数据 `category.header.categories` 的第一项）
      name: 'single-category',
      label: '单个分类',
      props: {
        searchPlaceholder: '请输入商品名称',
        selectedId: 'veg',
        categories: [{ id: 'veg', label: '蔬菜豆制品' }],
      },
    },
    {
      // 多状态：真实数据 `category.header.categories` 的全部十二个分类，选中「火锅到家」
      name: 'all-categories',
      label: '全部十二个分类',
      props: {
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
    },
  ],
})
