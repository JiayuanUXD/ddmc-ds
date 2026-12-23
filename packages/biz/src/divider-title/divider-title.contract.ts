import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { dividerTitleMeta } from './divider-title.meta.js'

export const dividerTitleContract = defineContract({
  ...dividerTitleMeta,
  label: '分隔标题',
  layer: 'biz',
  status: 'draft',
  summary: '信息流/推荐商品流上方的居中分隔标题（如“猜你喜欢”、“为你推荐”），两侧菱形点与细线居中排布',
  source: 'packages/biz/src/divider-title',
  props: z.object({
    text: z.string().default('猜你喜欢').meta({ label: '标题文字', description: '居中显示的标题文本，如“猜你喜欢”' }),
    size: z.enum(['default', 'compact']).default('default').meta({ label: '尺寸', description: 'default 整行高 36；compact 整行高 18（购物车猜你喜欢用）' }),
  }),
  callbacks: [
    {
      name: 'onPress',
      label: '标题点击回调',
      description: '点击标题整体触发，载荷是标题文字（阶段 4–5 修复波 Track 3：此前实现里有 onPress 但契约没登记）',
      payload: z.object({ text: z.string() }),
    },
  ],
  variants: [
    { name: 'default', label: '猜你喜欢（默认）', props: { text: '猜你喜欢' } },
    { name: 'recommend', label: '为你推荐', props: { text: '为你推荐' } },
    { name: 'compact', label: '紧凑（购物车）', props: { text: '猜你喜欢', size: 'compact' } },
  ],
})
