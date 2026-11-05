import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { priceTextTagMeta } from './price-text-tag.meta.js'

const VARIANTS = ['pinkPrice', 'pinkText', 'redText'] as const

export const priceTextTagContract = defineContract({
  ...priceTextTagMeta,
  label: '价格文字标签',
  layer: 'biz',
  status: 'stable',
  summary: '"今日疯抢"场景中非标准疯抢价的特殊价格标签（尝鲜价、补贴价等）',
  source: 'packages/biz/src/price-text-tag',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '10145:67460' },
  props: z.object({
    variant: z.enum(VARIANTS).meta({
      label: '风格',
      description: 'pinkPrice=粉底价格（可带划线原价）、pinkText=粉底文字（尝鲜/促销场景）、redText=红底文字（补贴/强调场景）',
    }),
    price: z.string().optional().meta({ label: '价格', description: 'variant="pinkPrice" 时使用的价格数字字符串，如 "6.5"' }),
    originalPrice: z.string().optional().meta({ label: '划线原价', description: 'variant="pinkPrice" 时可选的划线原价，如 "23.88"' }),
    text: z.string().optional().meta({ label: '文字', description: 'variant="pinkText"/"redText" 时使用的文字内容，如 "尝鲜价¥16.55"' }),
  }),
  variants: [
    { name: 'pink-price', label: '粉底价格', props: { variant: 'pinkPrice', price: '6.5' } },
    { name: 'pink-price-with-original', label: '粉底价格 + 划线原价', props: { variant: 'pinkPrice', price: '6.5', originalPrice: '23.88' } },
    { name: 'pink-text', label: '粉底文字（尝鲜价等）', props: { variant: 'pinkText', text: '尝鲜价¥16.55' } },
    { name: 'red-text', label: '红底文字（补贴价等）', props: { variant: 'redText', text: '补贴价¥99.9' } },
  ],
})
