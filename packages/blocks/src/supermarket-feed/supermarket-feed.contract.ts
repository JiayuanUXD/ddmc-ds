import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'
import { waterfallProductSchema } from '../product-waterfall/product-waterfall.contract.js'

/** 二级分类里代表「不筛选」的名称 */
export const ALL_SUB_CATEGORY = '全部'

export const supermarketProductSchema = waterfallProductSchema.extend({
  isNew: z.boolean().optional().meta({ label: '新品标签' }),
  subCategory: z.string().optional().meta({ label: '所属二级分类' }),
})

export const supermarketFeedProps = z.object({
  groups: z
    .array(
      z.object({
        categoryId: z.string().meta({ label: '一级分类 ID' }),
        poster: z
          .object({
            image: z.string().meta({ label: '海报图片 URL' }),
            label: z.string().meta({ label: '海报说明（读屏用）' }),
          })
          .optional()
          .meta({ label: '活动海报', description: '占左列第一格' }),
        products: z.array(supermarketProductSchema).meta({ label: '商品列表' }),
      }),
    )
    .min(1)
    .meta({ label: '各分类的商品' }),
  activeCategory: z.string().meta({ label: '当前一级分类 ID' }),
  activeSubCategory: z.string().optional().meta({ label: '当前二级分类', description: `不传或「${ALL_SUB_CATEGORY}」时不筛选` }),
})

const product = (id: string, title: string, price: string, extra: Record<string, unknown> = {}) => ({
  id,
  title,
  price,
  image: placeholderImage(title, 300, 300),
  ...extra,
})

export const supermarketFeedDef = blockDef({
  name: 'SupermarketFeed',
  label: '超市商品流',
  version: '1.0.0',
  status: 'draft',
  summary: '按一级、二级分类切换的双列商品流，左列首位可放一张活动海报',
  source: 'packages/blocks/src/supermarket-feed',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '27004:54915' },
  props: supermarketFeedProps,
  slots: ['content'],
  events: [
    { name: 'cardPress', label: '点击商品卡片', payload: z.object({ id: z.string() }) },
    { name: 'add', label: '点击加购', payload: z.object({ id: z.string() }) },
    { name: 'posterPress', label: '点击活动海报', payload: z.object({ categoryId: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '海报加商品',
      props: {
        activeCategory: 'recommend',
        groups: [
          {
            categoryId: 'recommend',
            poster: { image: placeholderImage('活动海报', 364, 546), label: '燕麦早餐奶活动' },
            products: [product('p1', '叮咚定制三色果蔬虾片50g', '38.76', { isNew: true, star: true }), product('p2', '叮咚V5咸干花生仁 180g', '12.80')],
          },
        ],
      },
    },
    {
      name: 'out-of-stock',
      label: '缺货（异常）',
      props: {
        activeCategory: 'snacks',
        groups: [{ categoryId: 'snacks', products: [product('p3', '叮咚V5咸干花生仁 180g', '12.80', { outOfStock: true }), product('p4', '叮咚定制三色果蔬虾片50g', '38.76')] }],
      },
    },
    {
      name: 'empty',
      label: '分类暂无商品（空态）',
      props: { activeCategory: 'wine', groups: [{ categoryId: 'recommend', products: [] }] },
    },
  ],
})
