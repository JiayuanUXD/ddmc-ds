import { z } from 'zod'
import { badgeDataSchema, defineContract, placeholderImage } from '@ddmc-ds/ui/contracts'
import { iconGridMeta } from './icon-grid.meta.js'

const iconGridItemSchema = z.object({
  id: z.string().meta({ label: '唯一标识', description: '导航项唯一 key' }),
  label: z.string().meta({ label: '导航标签', description: '导航项文字标签' }),
  icon: z.string().meta({ label: '图标地址', description: '图标图片 URL' }),
  badge: badgeDataSchema.optional().meta({
    label: '角标',
    description: '右上角红色角标的数据（CONVENTIONS §7：与 Badge 共用 badgeDataSchema，类型为 text 时取 text、count 时取数值）',
  }),
  iconSize: z.enum(['48', '38']).optional().meta({ label: '图标尺寸', description: '48（标准行）或 38（小图标行）' }),
})

export const iconGridContract = defineContract({
  ...iconGridMeta,
  label: '金刚位',
  layer: 'biz',
  status: 'draft',
  summary: '首页入口导航宫格：squircle 图标 + 文字标签，支持多行排列与底部分页指示器',
  source: 'packages/biz/src/icon-grid',
  props: z.object({
    items: z.array(iconGridItemSchema).meta({ label: '导航项列表', description: '金刚位导航项数组' }),
    columns: z.number().default(5).meta({ label: '每行列数', description: '每行展示的列数，默认 5' }),
    activePage: z.number().optional().meta({ label: '当前页码', description: '底部分页指示器当前页（0-indexed）' }),
    totalPages: z.number().optional().meta({ label: '总页数', description: '底部分页指示器总页数（≥2 时展示）' }),
  }),
  callbacks: [
    {
      name: 'onSelect',
      label: '导航项选中回调',
      description: '点击某个导航项时触发，载荷是被点的导航项 key',
      payload: z.object({ key: z.string() }),
    },
  ],
  variants: [
    {
      name: 'default',
      label: '五列双行默认态',
      props: {
        columns: 5,
        items: [
          { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', 120, 120), badge: { type: 'text', text: '热卖' } },
          { id: '2', label: '时令水果', icon: placeholderImage('时令水果', 120, 120) },
          { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', 120, 120) },
          { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', 120, 120) },
          { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
        ],
      },
    },
    {
      name: 'with-indicator',
      label: '带分页指示器',
      props: {
        columns: 5,
        activePage: 0,
        totalPages: 2,
        items: [
          { id: '1', label: '新鲜蔬菜', icon: placeholderImage('新鲜蔬菜', 120, 120) },
          { id: '2', label: '时令水果', icon: placeholderImage('时令水果', 120, 120) },
          { id: '3', label: '肉禽蛋品', icon: placeholderImage('肉禽蛋品', 120, 120) },
          { id: '4', label: '海鲜水产', icon: placeholderImage('海鲜水产', 120, 120) },
          { id: '5', label: '乳品烘焙', icon: placeholderImage('乳品烘焙', 120, 120) },
        ],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
