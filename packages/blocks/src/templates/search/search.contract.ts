import { z } from 'zod'
import { searchAppearanceSchema } from '../../search-appearance.js'
import { templateDef } from '../../define.js'
export const searchTemplateDef = templateDef({
  name: 'SearchTemplate',
  label: '搜索页骨架',
  version: '1.0.0',
  status: 'draft',
  summary: '状态栏、按浏览方向分段收起/恢复的搜索头、独立滚动内容及透明底部横条；组合现有组件',
  source: 'packages/blocks/src/templates/search',
  props: z.object({
    headerImage: z.string().optional().meta({label:'活动头图地址'}),
    appearance: searchAppearanceSchema.optional().meta({label:'搜索头部样式'}),
    statusBarDensity: z
      .enum(['compact', 'default'])
      .default('compact')
      .meta({ label: '系统状态栏密度', description: '设计参考默认44px；iPhone样机使用库标准59px状态栏' }),
  }),
  slots: ['header', 'content', 'footer'],
  variants: [
    { name: 'default', label: '搜索页', props: {} },
    {
      // 多状态：默认密度状态栏（`statusBarDensity` 枚举的另一取值）
      name: 'default-density',
      label: '默认密度状态栏',
      props: { statusBarDensity: 'default' },
    },
  ],
})
