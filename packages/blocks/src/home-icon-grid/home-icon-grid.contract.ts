// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/金刚位区/index.tsx`。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const homeIconGridItemSchema = z.object({
  id: z.string().meta({ label: '唯一标识' }),
  label: z.string().meta({ label: '分类标题' }),
  icon: z.string().meta({ label: '图标 URL' }),
  badge: z.string().optional().meta({ label: '角标文案' }),
  small: z.boolean().optional().meta({ label: '是否为小尺寸图标 (38px)' }),
})

export const homeIconGridProps = z.object({
  items: z.array(homeIconGridItemSchema).min(1).meta({ label: '金刚位入口列表' }),
  columns: z.number().int().default(5).meta({ label: '每行列数' }),
  activePage: z.number().int().default(0).meta({ label: '当前页' }),
  totalPages: z.number().int().default(1).meta({ label: '总页数' }),
})

export const homeIconGridDef = blockDef({
  name: 'HomeIconGrid',
  label: '首页金刚位楼层',
  version: '1.0.0',
  status: 'stable',
  summary: '首页核心品类金刚位宫格楼层，支持 5 列多行、分页指示器、大/小图标及角标',
  source: 'packages/blocks/src/home-icon-grid',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeIconGridProps,
  slots: ['content'],
  events: [
    { name: 'itemPress', label: '点击金刚位入口', payload: z.object({ id: z.string(), label: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认首页金刚位',
      props: {
        items: [
          { id: '1', label: '菜豆制品', icon: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=100' },
          { id: '2', label: '肉禽蛋', icon: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=100' },
          { id: '3', label: '水产海鲜', icon: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=100' },
          { id: '4', label: '水果鲜花', icon: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=100', badge: '新' },
          { id: '5', label: '速食冻品', icon: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=100' },
        ],
        columns: 5,
        activePage: 0,
        totalPages: 1,
      },
    },
  ],
})
