import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { moduleTitleMeta } from './module-title.meta.js'

export const moduleTitleContract = defineContract({
  ...moduleTitleMeta,
  label: '模块标题',
  layer: 'biz',
  status: 'stable',
  summary: '首页各功能区块的艺术字标题，使用 SVG 渐变字形组合渲染，极具品牌质感',
  source: 'packages/biz/src/module-title',
  props: z.object({
    variant: z.enum(['today-frenzy']).default('today-frenzy').meta({
      label: '变体',
      description: '模块标题变体，目前支持“today-frenzy”（今日疯抢）',
    }),
  }),
  variants: [
    { name: 'today-frenzy', label: '今日疯抢', props: { variant: 'today-frenzy' } },
  ],
})
