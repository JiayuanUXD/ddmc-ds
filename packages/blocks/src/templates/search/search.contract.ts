import { z } from 'zod'
import { templateDef } from '../../define.js'
export const searchTemplateDef = templateDef({
  name: 'SearchTemplate',
  label: '搜索页骨架',
  version: '1.0.0',
  status: 'draft',
  summary: '状态栏、按浏览方向分段收起/恢复的搜索头、独立滚动内容及透明底部横条；组合现有组件',
  source: 'packages/blocks/src/templates/search',
  props: z.object({
    statusBarDensity: z
      .enum(['compact', 'default'])
      .default('compact')
      .meta({ label: '系统状态栏密度', description: '设计参考默认44px；iPhone样机使用库标准59px状态栏' }),
  }),
  slots: ['header', 'content', 'footer'],
  variants: [{ name: 'default', label: '搜索页', props: {} }],
})
