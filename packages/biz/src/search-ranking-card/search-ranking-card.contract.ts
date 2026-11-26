import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { searchRankingCardMeta } from './search-ranking-card.meta.js'
import { searchProductSchema } from '../search-products.js'
export const searchRankingCardContract = defineContract({
  ...searchRankingCardMeta,
  label: '搜索榜单卡',
  layer: 'biz',
  status: 'draft',
  summary: '搜索榜单卡，按叮咚既有基础组件和语义变量组合',
  source: 'packages/biz/src/search-ranking-card',
  figma: {file:'SqyZjJ4dOJ6cPnzsD5iDFP',node:'12694:8562'},
  props: z.object({
    layout: z.enum(['card', 'list']).optional().meta({ label: '布局' }),
    title: z.string().optional().meta({ label: '榜单标题' }),
    subtitle: z.string().optional().meta({ label: '榜单说明' }),
    products: z.array(searchProductSchema).optional().meta({ label: '榜单商品' }),
  }),
  callbacks: [
    { name: 'onPress', label: '查看榜单' },
    {
      name: 'onProductPress',
      label: '查看商品',
      payload: z.object({ key: z.string().meta({ label: '商品标识' }) }),
    },
  ],
  variants: [
    { name: 'card', label: '搜索榜单卡 · card', props: { layout: 'card' } },
    { name: 'list', label: '搜索榜单卡 · list', props: { layout: 'list' } },
  ],
})
