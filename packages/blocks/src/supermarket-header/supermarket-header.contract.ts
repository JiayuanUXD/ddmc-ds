import { z } from 'zod'
import { blockDef } from '../define.js'

export const supermarketCategorySchema = z.object({
  id: z.string().meta({ label: '分类 ID' }),
  name: z.string().meta({ label: '分类名称' }),
  subCategories: z
    .array(z.string())
    .optional()
    .default([])
    .meta({ label: '二级分类', description: '吸顶后显示在一级分类下面；第一项一般是「全部」' }),
})

export const supermarketHeaderProps = z.object({
  title: z.string().meta({ label: '页面标题' }),
  subtitle: z.string().optional().meta({ label: '标题右侧说明' }),
  categories: z.array(supermarketCategorySchema).min(1).meta({ label: '一级分类' }),
  activeCategory: z.string().meta({ label: '当前一级分类 ID' }),
  activeSubCategory: z.string().optional().meta({ label: '当前二级分类', description: '不传时选中第一项' }),
  pinned: z
    .boolean()
    .optional()
    .default(false)
    .meta({ label: '固定为吸顶态', description: 'true=按吸顶后的样子占位渲染（页面状态演示用）；false=随页面滚动自动切换' }),
  embedded: z
    .boolean()
    .optional()
    .meta({ label: '嵌入首页频道', description: 'true=挂在首页统一 HomeHeader 下方，省略独立状态栏与标题行' }),
})

const demoCategories = [
  { id: 'recommend', name: '推荐', subCategories: ['全部', '当季尝鲜', '回购榜'] },
  { id: 'drinks', name: '饮品', subCategories: ['全部', '果汁饮料', '精酿/啤酒', '茶饮料', '碳酸饮料', '果酒/预调酒'] },
  { id: 'snacks', name: '零食', subCategories: ['全部', '坚果炒货', '膨化食品'] },
  { id: 'instant', name: '速食', subCategories: ['全部', '方便面', '自热锅'] },
  { id: 'care', name: '洗护', subCategories: ['全部'] },
  { id: 'paper', name: '纸品', subCategories: ['全部'] },
]

export const supermarketHeaderDef = blockDef({
  name: 'SupermarketHeader',
  label: '超市页头',
  version: '1.0.0',
  status: 'draft',
  summary: '叮咚超市页头：标题行浮在头图上；页面上滑后变成白底吸顶，并带出一级分类与二级分类',
  source: 'packages/blocks/src/supermarket-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '27004:54446' },
  props: supermarketHeaderProps,
  slots: ['content'],
  events: [
    { name: 'categoryChange', label: '切换一级分类', payload: z.object({ id: z.string() }) },
    { name: 'subCategoryChange', label: '切换二级分类', payload: z.object({ name: z.string() }) },
  ],
  variants: [
    {
      name: 'expanded',
      label: '展开（浮在头图上）',
      props: { title: '叮咚超市', subtitle: '生活好物，一站到家', categories: demoCategories, activeCategory: 'recommend' },
    },
    {
      name: 'pinned',
      label: '吸顶（带两级分类）',
      props: {
        title: '叮咚超市',
        subtitle: '生活好物，一站到家',
        categories: demoCategories,
        activeCategory: 'drinks',
        activeSubCategory: '全部',
        pinned: true,
      },
    },
  ],
})
