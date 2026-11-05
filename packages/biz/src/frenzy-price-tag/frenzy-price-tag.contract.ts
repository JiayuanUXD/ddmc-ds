import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyPriceTagMeta } from './frenzy-price-tag.meta.js'

export const frenzyPriceTagContract = defineContract({
  ...frenzyPriceTagMeta,
  label: '疯抢价标签',
  layer: 'biz',
  status: 'stable',
  summary: '"今日疯抢"场次专属价格标签：渐变红底价格 + "抢"角标',
  source: 'packages/biz/src/frenzy-price-tag',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '10145:21485' },
  props: z.object({
    price: z.string().meta({ label: '价格', description: '疯抢价格文字，如 "5.8"、"19.88"、"190.88"；只负责展示，不做数字格式化' }),
  }),
  variants: [
    { name: 'short', label: '一位小数（如 5.8）', props: { price: '5.8' } },
    { name: 'medium', label: '两位整数+小数（如 19.88）', props: { price: '19.88' } },
    { name: 'long', label: '三位整数+小数（如 190.88）', props: { price: '190.88' } },
  ],
})
