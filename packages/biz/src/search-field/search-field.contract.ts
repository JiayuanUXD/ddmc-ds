import { z } from 'zod'
import { defineContract, badgeDataSchema, placeholderImage } from '@ddmc-ds/ui/contracts'
import { searchFieldMeta } from './search-field.meta.js'
export const searchFieldContract = defineContract({
  ...searchFieldMeta,
  label: '搜索输入栏',
  layer: 'biz',
  status: 'draft',
  source: 'packages/biz/src/search-field',
  summary: '搜索输入栏，保留搜索2026原稿，按库规则组合',
  props: z.object({
    appearance: z.enum(['default','overlay','overlay-inverse']).optional().meta({label:'外观',description:'头图模式；inverse反白'}),
    surfaceProgress: z.number().min(0).max(1).optional().meta({label:'背景收起进度',description:'头图外观从0逐渐过渡到1的普通表面外观，不改变输入或触控尺寸'}),
    resultLayout: z.enum(['grid','list']).optional().meta({label:'当前商品排布',description:'图标显示点击后切换的目标排布'}),
    mode: z.enum(['idle', 'editing', 'results']).optional().meta({ label: '搜索模式', description: '商品搜索支持 idle、editing、results' }),
    value: z.string().optional().meta({ label: '受控关键词' }),
    defaultValue: z.string().optional().meta({ label: '初始关键词' }),
    placeholder: z.string().optional().meta({ label: '占位词' }),
    showBadge: z.boolean().optional().meta({ label: '显示底纹标签' }),
    badge: badgeDataSchema.optional().meta({ label: '购物车角标' }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '关键词变化',
      payload: z.object({ value: z.string().meta({ label: '关键词' }) }),
    },
    {
      name: 'onSearch',
      label: '搜索提交',
      payload: z.object({ keyword: z.string().meta({ label: '关键词' }) }),
    },
    { name: 'onBackPress', label: '返回' },
    { name: 'onCartPress', label: '购物车' },
    { name: 'onLayoutPress', label: '布局切换' },
    { name: 'onVoicePress', label: '语音' },
  ],
  variants: [
    { name: 'idle', label: '搜索 · idle', props: { mode: 'idle', value: '' } },
    { name: 'editing', label: '搜索 · editing', props: { mode: 'editing', value: '酸奶' } },
    { name: 'results', label: '搜索 · results', props: { mode: 'results', value: '酸奶' } },
  ],
})
