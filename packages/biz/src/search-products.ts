import { z } from 'zod'
export const searchProductSchema = z.object({
  key: z.string().meta({ label: '商品标识' }),
  image: z.string().meta({ label: '商品图片' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
  priceTone: z.enum(['default', 'member']).optional().meta({ label: '价格类型' }),
  originPrice: z.string().optional().meta({ label: '原价' }),
  orderCount: z.string().optional().meta({ label: '购买人数' }),
})
export type SearchProduct = z.infer<typeof searchProductSchema>
