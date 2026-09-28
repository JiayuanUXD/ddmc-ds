import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { ingredientBadgeMeta } from './ingredient-badge.meta.js'

export const ingredientBadgeContract = defineContract({
  ...ingredientBadgeMeta,
  label: '配料标识',
  layer: 'biz',
  status: 'stable',
  summary: '商详配料表等场景的认证标识（如“配料干净”），左侧绿色盾牌图形、右侧绿底白色文案与右箭头',
  source: 'packages/biz/src/ingredient-badge',
  props: z.object({
    label: z.string().default('配料干净').meta({ label: '认证文案', description: '如“配料干净”、“有机认证”' }),
  }),
  callbacks: [{ name: 'onPress', label: '点击回调', description: '点击配料标识触发' }],
  variants: [
    { name: 'clean', label: '配料干净', props: { label: '配料干净' } },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
