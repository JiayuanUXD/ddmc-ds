import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const categoryGroupSchema = z.object({
  title: z.string().meta({ label: '分组标题' }),
  items: z
    .array(
      z.object({
        id: z.string().meta({ label: '分类 ID' }),
        name: z.string().meta({ label: '分类名称' }),
        icon: z.string().meta({ label: '分类图标' }),
      }),
    )
    .meta({ label: '分类列表' }),
})

export const categoryAllPanelProps = z.object({
  selectedId: z.string().default('seafood').meta({ label: '当前选中的分类 ID' }),
  groups: z.array(categoryGroupSchema).meta({ label: '分类分组列表' }),
})

export const categoryAllPanelDef = blockDef({
  name: 'CategoryAllPanel',
  label: '分类聚合面板',
  version: '1.0.0',
  status: 'draft',
  summary: '分类页点击「全部」后展开的分类聚合面板，按热门分类、季节限定、特色推荐等分组以 5 列图标展示',
  source: 'packages/blocks/src/category-all-panel',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:88231' },
  props: categoryAllPanelProps,
  slots: ['content'],
  events: [
    { name: 'select', label: '选择分类', payload: z.object({ id: z.string(), name: z.string() }) },
    { name: 'collapse', label: '点击收起' },
  ],
  variants: [
    {
      name: 'default',
      label: '全部分类聚合面板',
      props: {
        selectedId: 'seafood',
        groups: [
          {
            title: '热门分类',
            items: [
              { id: 'fruit', name: '水果鲜花', icon: placeholderImage('水果', 88, 88) },
              { id: 'veg', name: '蔬菜豆制品', icon: placeholderImage('蔬菜', 88, 88) },
              { id: 'meat', name: '肉禽蛋', icon: placeholderImage('肉禽', 88, 88) },
              { id: 'seafood', name: '水产海鲜', icon: placeholderImage('海鲜', 88, 88) },
              { id: 'dairy', name: '乳品烘焙', icon: placeholderImage('乳品', 88, 88) },
            ],
          },
          {
            title: '季节限定',
            items: [
              { id: 'summer', name: '清凉一夏', icon: placeholderImage('清凉', 88, 88) },
              { id: 'deli', name: '熟食卤味', icon: placeholderImage('卤味', 88, 88) },
              { id: 'drink', name: '冰品酒饮', icon: placeholderImage('酒饮', 88, 88) },
            ],
          },
          {
            title: '特色推荐',
            items: [
              { id: 'breakfast', name: '营养早餐', icon: placeholderImage('早餐', 88, 88) },
              { id: 'organic', name: '有机生活', icon: placeholderImage('有机', 88, 88) },
              { id: 'quality', name: '品质之爱', icon: placeholderImage('品质', 88, 88) },
            ],
          },
        ],
      },
    },
    {
      // 空态：没有分类分组（`groups` 允许为空数组）
      name: 'empty',
      label: '空全部分类（空态）',
      props: { selectedId: 'seafood', groups: [] },
    },
    {
      // 边界：只有一个分组（真实数据 `category.allPanel.groups` 的第一组）
      name: 'single-group',
      label: '单个分组',
      props: {
        selectedId: 'seafood',
        groups: [
          {
            title: '热门分类',
            items: [
              { id: 'fruit', name: '水果鲜花', icon: placeholderImage('水果', 48, 48) },
              { id: 'seafood', name: '水产海鲜', icon: placeholderImage('水产', 48, 48) },
            ],
          },
        ],
      },
    },
    {
      // 多状态：选中「水果鲜花」（真实页面 `category` 的 `categoryId` 变量取值之一）
      name: 'fruit-selected',
      label: '选中水果鲜花',
      props: {
        selectedId: 'fruit',
        groups: [
          {
            title: '热门分类',
            items: [
              { id: 'fruit', name: '水果鲜花', icon: placeholderImage('水果', 48, 48) },
              { id: 'veg', name: '蔬菜豆制品', icon: placeholderImage('蔬菜', 48, 48) },
            ],
          },
        ],
      },
    },
  ],
})

export default categoryAllPanelDef
