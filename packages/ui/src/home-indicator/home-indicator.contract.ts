import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { homeIndicatorMeta } from './home-indicator.meta.js'

const MODES = ['light', 'dark'] as const

export const homeIndicatorContract = defineContract({
  ...homeIndicatorMeta,
  label: '横条',
  layer: 'ui',
  status: 'draft',
  summary: '页面底部 iOS 横条（Home Indicator），仅用于 mockup 还原真实手机页面效果',
  source: 'packages/ui/src/home-indicator',
  props: z.object({
    mode: z.enum(MODES).optional().meta({
      label: '模式',
      description: 'light=黑色横条（浅色页面，默认），dark=白色横条（深色页面）',
    }),
  }),
  variants: [
    { name: 'light', label: '浅色页面（黑色横条，默认）', props: { mode: 'light' } },
    { name: 'dark', label: '深色页面（白色横条）', props: { mode: 'dark' } },
  ],
})
