import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { iconGridMeta } from './icon-grid.meta.js'

const iconGridItemSchema = z.object({
  id: z.string().meta({ label: '唯一标识', description: '导航项唯一 key' }),
  label: z.string().meta({ label: '导航标签', description: '导航项文字标签' }),
  icon: z.string().meta({ label: '图标地址', description: '图标图片 URL' }),
  badge: z.string().optional().meta({ label: '角标文案', description: '右上角红色角标文案，如“新”' }),
  iconSize: z.enum(['48', '38']).optional().meta({ label: '图标尺寸', description: '48（标准行）或 38（小图标行）' }),
})

export const iconGridContract = defineContract({
  ...iconGridMeta,
  label: '金刚位',
  layer: 'biz',
  status: 'stable',
  summary: '首页入口导航宫格：squircle 图标 + 文字标签，支持多行排列与底部分页指示器',
  source: 'packages/biz/src/icon-grid',
  props: z.object({
    items: z.array(iconGridItemSchema).meta({ label: '导航项列表', description: '金刚位导航项数组' }),
    columns: z.number().default(5).meta({ label: '每行列数', description: '每行展示的列数，默认 5' }),
    activePage: z.number().optional().meta({ label: '当前页码', description: '底部分页指示器当前页（0-indexed）' }),
    totalPages: z.number().optional().meta({ label: '总页数', description: '底部分页指示器总页数（≥2 时展示）' }),
  }),
  callbacks: [
    { name: 'onItemPress', label: '导航项点击回调', description: '点击某个导航项时触发' },
  ],
  variants: [
    {
      name: 'default',
      label: '五列双行默认态',
      props: {
        columns: 5,
        items: [
          { id: '1', label: '新鲜蔬菜', icon: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=120', badge: '热卖' },
          { id: '2', label: '时令水果', icon: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=120' },
          { id: '3', label: '肉禽蛋品', icon: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=120' },
          { id: '4', label: '海鲜水产', icon: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=120' },
          { id: '5', label: '乳品烘焙', icon: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=120' },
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
          { id: '1', label: '新鲜蔬菜', icon: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=120' },
          { id: '2', label: '时令水果', icon: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=120' },
          { id: '3', label: '肉禽蛋品', icon: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=120' },
          { id: '4', label: '海鲜水产', icon: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=120' },
          { id: '5', label: '乳品烘焙', icon: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=120' },
        ],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
