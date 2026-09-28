import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { mindBeltMeta } from './mind-belt.meta.js'

export const mindBeltContract = defineContract({
  ...mindBeltMeta,
  label: '心智腰封',
  layer: 'biz',
  status: 'draft',
  summary: '商品详情首屏卡片顶部的"品质之爱"心智条，右侧带专区入口',
  source: 'packages/biz/src/mind-belt',
  props: z.object({
    label: z.string().meta({ label: '标签文字', description: '右侧心智专区名，如 "有机汇"' }),
  }),
  callbacks: [{ name: 'onPress', label: '点击回调', description: '点击右侧标签区域触发' }],
  variants: [{ name: 'default', label: '默认', props: { label: '有机汇' } }],
})
