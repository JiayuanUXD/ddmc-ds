import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'

export const mindBeltContract = defineContract({
  name: 'MindBelt',
  label: '心智腰封',
  layer: 'biz',
  version: '1.0.0',
  status: 'stable',
  summary: '商品详情首屏卡片顶部的"品质之爱"心智条，右侧带专区入口',
  props: z.object({
    label: z.string().meta({ label: '标签文字', description: '右侧心智专区名，如 "有机汇"' }),
    onPress: z.custom<() => void>().optional().meta({ label: '点击回调', description: '点击右侧标签区域触发' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [{ name: 'default', label: '默认', props: { label: '有机汇' } }],
  events: [{ name: 'press', label: '点击' }],
})
