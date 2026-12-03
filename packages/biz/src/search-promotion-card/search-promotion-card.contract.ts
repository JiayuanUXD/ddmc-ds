import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { searchPromotionCardMeta } from './search-promotion-card.meta.js'
import { searchProductSchema } from '../search-products.js'
export const searchPromotionCardContract = defineContract({
  ...searchPromotionCardMeta,
  label: '搜索促销卡',
  layer: 'biz',
  status: 'draft',
  summary: '搜索促销卡，复用既有组件与变量；全部活动类型仅浅色，夜间仍保持浅色',
  source: 'packages/biz/src/search-promotion-card',
  props: z.object({
    layout: z.enum(['card', 'list']).optional().meta({ label: '布局' }),
    kind: z.enum(['exchange', 'multi-buy', 'bundle']).optional().meta({ label: '活动类型', description: 'exchange换购、multi-buy多买多折、bundle搭配购均只使用浅色' }),
    content: z.enum(['static', 'carousel']).optional().meta({ label: '展示方式' }),
    title: z.string().optional().meta({ label: '活动标题' }),
    products: z.array(searchProductSchema).optional().meta({ label: '商品列表', description: '轮播最多展示前9件商品，静态最多3件；超出部分不渲染。窄卡每3件为一页，指示器与实际页数对应' }),
  }),
  callbacks: [
    { name: 'onPress', label: '更多活动' },
    {
      name: 'onProductPress',
      label: '查看商品',
      payload: z.object({ key: z.string().meta({ label: '商品标识' }) }),
    },
    {
      name: 'onCartPress',
      label: '加购商品',
      payload: z.object({ key: z.string().meta({ label: '商品标识' }) }),
    },
  ],
  variants: [
    {
      name: 'card-exchange-carousel',
      label: '搜索促销卡 · card-exchange-carousel',
      props: { layout: 'card', kind: 'exchange', content: 'carousel' },
    },
    {
      name: 'card-bundle-carousel',
      label: '搜索促销卡 · card-bundle-carousel',
      props: { layout: 'card', kind: 'bundle', content: 'carousel' },
    },
    {
      name: 'card-multi-buy-carousel',
      label: '搜索促销卡 · card-multi-buy-carousel',
      props: { layout: 'card', kind: 'multi-buy', content: 'carousel' },
    },
    {
      name: 'card-exchange-static',
      label: '搜索促销卡 · card-exchange-static',
      props: { layout: 'card', kind: 'exchange', content: 'static' },
    },
    {
      name: 'list-exchange-static',
      label: '搜索促销卡 · list-exchange-static',
      props: { layout: 'list', kind: 'exchange', content: 'static' },
    },
    {
      name: 'list-exchange-carousel',
      label: '搜索促销卡 · list-exchange-carousel',
      props: { layout: 'list', kind: 'exchange', content: 'carousel' },
    },
    {
      name: 'list-multi-buy-carousel',
      label: '搜索促销卡 · list-multi-buy-carousel',
      props: { layout: 'list', kind: 'multi-buy', content: 'carousel' },
    },
    {
      name: 'list-bundle-carousel',
      label: '搜索促销卡 · list-bundle-carousel',
      props: { layout: 'list', kind: 'bundle', content: 'carousel' },
    },
  ],
})
