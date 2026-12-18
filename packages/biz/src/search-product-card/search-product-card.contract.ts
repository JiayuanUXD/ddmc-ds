import { z } from 'zod'
import { defineContract, badgeDataSchema, placeholderImage } from '@ddmc-ds/ui/contracts'
import { searchProductCardMeta } from './search-product-card.meta.js'
export const searchProductCardContract = defineContract({
  ...searchProductCardMeta,
  label: '搜索活动商品',
  layer: 'biz',
  status: 'draft',
  source: 'packages/biz/src/search-product-card',
  summary: '搜索活动商品，保留搜索2026原稿，按库规则组合',
  props: z.object({
    layout: z.enum(['compact-row', 'search-tile']).optional().meta({ label: '布局' }),
    image: z.string().meta({ label: '商品图' }),
    title: z.string().meta({ label: '商品标题' }),
    price: z.string().meta({ label: '售价' }),
    unit: z.string().optional().meta({ label: '单位' }),
    originPrice: z.string().optional().meta({ label: '原价' }),
    priceTone: z.enum(['default', 'member']).optional().meta({ label: '价格类型' }),
    promotionLabel: z.string().optional().meta({label:'促销标签，复用Tag'}),
    orderCount: z.string().optional().meta({ label: '购买人数' }),
    badge: badgeDataSchema.optional().meta({ label: '加购角标' }),
  }),
  callbacks: [
    {
      name: 'onPress',
      label: '查看商品',
      payload: z.object({
        title: z.string().meta({ label: '商品标题' }),
        price: z.string().meta({ label: '售价' }),
      }),
    },
    {
      name: 'onCartPress',
      label: '加购商品',
      payload: z.object({
        title: z.string().meta({ label: '商品标题' }),
        price: z.string().meta({ label: '售价' }),
      }),
    },
  ],
  variants: [
    {
      name: 'compact-row',
      label: '搜索活动商品 · compact-row',
      props: { layout: 'compact-row', image: '', title: '贵妃芒 约800g', price: '38.76' },
    },
    {
      name: 'search-tile',
      label: '搜索活动商品 · search-tile',
      props: { layout: 'search-tile', image: '', title: '贵妃芒 约800g', price: '38.76' },
    },
  ],
})
