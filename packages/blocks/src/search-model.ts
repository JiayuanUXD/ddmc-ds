import { z } from 'zod'
import { marketingTagSchema } from '@ddmc-ds/biz/contracts'
import { cartItemSchema } from './cart-item-group/cart-item-group.contract.js'
export const searchProductSchema = z.object({
  id: z.string().meta({ label: '商品标识' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品图' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().optional().meta({ label: '单位' }),
  benefitPoint: z.string().optional().meta({ label: '卖点' }),
  originPrice: z.string().optional().meta({ label: '原价' }),
  orderCount: z.string().optional().meta({ label: '销量文案' }),
  sales: z.number().optional().meta({ label: '销量排序值' }),
  brand: z.string().optional().meta({ label: '品牌' }),
  titleTags: z
    .array(z.enum(['frenzy', 'presale', 'new', 'trend', 'momSelect', 'dingdongPick', 'meiQiLin']))
    .optional()
    .meta({ label: '标题业务标签' }),
  mktTags: z.array(marketingTagSchema).optional().meta({ label: '营销标签' }),
  star: z.boolean().optional().meta({ label: '五星标记' }),
  rankBanner: z.string().optional().meta({ label: '榜单横幅' }),
  promotion: z.boolean().optional().meta({ label: '参与活动' }),
})
export const searchViewSchema = z.enum([
  'discovery',
  'suggestions',
  'results',
  'mixed',
  'few',
  'empty',
  'empty-tags',
  'corrected',
])
export const filterSchema = z.object({
  key: z.string().meta({ label: '快筛标识' }),
  label: z.string().meta({ label: '快筛名称' }),
  image: z.string().meta({ label: '快筛图片' }),
  badgeText: z.string().optional().meta({ label: '角标文案' }),
})
export const sortSchema = z.object({
  key: z.string().meta({ label: '排序项' }),
  order: z.enum(['default', 'ascending', 'descending']).meta({ label: '排序方向' }),
})
export const cartUpdateSchema = z.object({
  items: z.array(cartItemSchema).meta({ label: '加购后商品' }),
  quantities: z.record(z.string(), z.number()).meta({ label: '加购后各商品数量' }),
  count: z.number().meta({ label: '总件数' }),
})
export const searchPayload = z.object({
  keyword: z.string().meta({ label: '搜索词' }),
  history: z.array(z.string()).meta({ label: '更新后的搜索历史' }),
  view: searchViewSchema.meta({ label: '搜索状态' }),
})
export const detailPayload = z.object({
  id: z.string().meta({ label: '商品标识' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '商品价格' }),
  image: z.string().meta({ label: '商品图片' }),
})
export const quantitiesSchema = z.record(z.string(), z.number()).meta({ label: '各商品件数' })
export type SearchProduct = z.infer<typeof searchProductSchema>
export function nextSearch(keyword: string, history: string[]) {
  const q = keyword.trim()
  return {
    keyword: q,
    history: [q, ...history.filter((x) => x !== q)].filter(Boolean).slice(0, 12),
    view: !q ? ('discovery' as const) : q === 'niurou' ? ('corrected' as const) : ('results' as const),
  }
}
export function nextCart(
  product: SearchProduct,
  items: z.infer<typeof cartItemSchema>[],
  quantities: Record<string, number>,
) {
  const found = items.find((p) => p.id === product.id)
  const count = (found ? (quantities[product.id] ?? found.quantity) : 0) + 1
  const next = found
    ? items.map((p) => (p.id === product.id ? { ...p, quantity: count } : p))
    : [
        ...items,
        {
          id: product.id,
          title: product.title,
          image: product.image,
          price: product.price,
          quantity: count,
          checked: true,
        },
      ]
  const nextQuantities = { ...quantities, [product.id]: count }
  return {
    items: next,
    quantities: nextQuantities,
    count: next.reduce((n, p) => n + (nextQuantities[p.id] ?? p.quantity), 0),
  }
}
