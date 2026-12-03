import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { statusBarMeta } from './status-bar.meta.js'

const THEMES = ['light', 'dark'] as const

export const statusBarContract = defineContract({
  ...statusBarMeta,
  label: '状态栏',
  layer: 'ui',
  status: 'draft',
  summary: '页面顶部 iOS 状态栏（时间 + 电量/信号图标），仅用于 mockup 还原真实手机页面效果',
  source: 'packages/ui/src/status-bar',
  props: z.object({
    density: z.enum(['default','compact']).optional().meta({label:'密度',description:'默认59px不变；compact复用44px，用于搜索2026参考稿'}),
    time: z.string().optional().meta({ label: '时间文字', description: '默认 "9:41"' }),
    theme: z.enum(THEMES).optional().meta({
      label: '主题',
      description: 'light=白色图标（适用深色/彩色背景，默认），dark=深色图标（适用白色/浅色背景）',
    }),
  }),
  variants: [
    {name:'compact',label:'搜索紧凑44px',props:{density:'compact',theme:'dark'}},
    { name: 'light', label: '浅色主题（深色背景，默认）', props: { theme: 'light' } },
    { name: 'dark', label: '深色主题（白色背景）', props: { theme: 'dark' } },
  ],
})
