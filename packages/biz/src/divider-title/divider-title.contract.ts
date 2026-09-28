import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { dividerTitleMeta } from './divider-title.meta.js'

export const dividerTitleContract = defineContract({
  ...dividerTitleMeta,
  label: '分隔标题',
  layer: 'biz',
  status: 'stable',
  summary: '信息流/推荐商品流上方的居中分隔标题（如“猜你喜欢”、“为你推荐”），两侧菱形点与细线居中排布',
  source: 'packages/biz/src/divider-title',
  props: z.object({
    text: z.string().default('猜你喜欢').meta({ label: '标题文字', description: '居中显示的标题文本，如“猜你喜欢”' }),
  }),
  variants: [
    { name: 'default', label: '猜你喜欢（默认）', props: { text: '猜你喜欢' } },
    { name: 'recommend', label: '为你推荐', props: { text: '为你推荐' } },
  ],
})
