import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { memberBadgeMeta } from './member-badge.meta.js'

export const memberBadgeContract = defineContract({
  ...memberBadgeMeta,
  label: '会员标识',
  layer: 'biz',
  status: 'stable',
  summary: '会员年限或等级胶囊角标（如“3年”），金色渐变胶囊背景搭配专属会员图标与文字',
  source: 'packages/biz/src/member-badge',
  props: z.object({
    level: z.string().default('3年').meta({ label: '会员等级/年限', description: '如“3年”、“1年”、“绿卡”' }),
  }),
  callbacks: [{ name: 'onPress', label: '点击回调', description: '点击会员角标触发' }],
  variants: [
    { name: 'three-years', label: '3年会员', props: { level: '3年' } },
    { name: 'one-year', label: '1年会员', props: { level: '1年' } },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
