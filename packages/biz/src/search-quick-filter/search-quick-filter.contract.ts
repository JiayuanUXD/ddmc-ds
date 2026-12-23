import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { searchQuickFilterMeta } from './search-quick-filter.meta.js'
export const searchQuickFilterContract = defineContract({
  ...searchQuickFilterMeta,
  label: '图片快筛',
  layer: 'biz',
  status: 'draft',
  summary: '图片快筛，按叮咚既有基础组件和语义变量组合',
  source: 'packages/biz/src/search-quick-filter',
  props: z.object({
    collapseProgress: z.number().min(0).max(1).optional().meta({ label: '收起进度', description: '图片与角标随进度淡出，达到1时保留同宽文字标签' }),
    contentSized: z.boolean().optional().meta({label:"内容自适应宽度",description:"页面快筛长词按内容扩宽，56px为下限；原组件默认固定56px不变"}),
    label: z.string().optional().meta({ label: '筛选名称' }),
    image: z.string().optional().meta({ label: '筛选图片' }),
    size: z.enum(['default', 'large']).optional().meta({ label: '文字尺寸' }),
    selected: z.boolean().optional().meta({ label: '受控选中' }),
    defaultSelected: z.boolean().optional().meta({ label: '默认选中' }),
    showBadge: z.boolean().optional().meta({ label: '显示角标' }),
    badgeText: z.string().optional().meta({ label: '角标文案' }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '选中变化',
      payload: z.object({ checked: z.boolean().meta({ label: '是否选中' }) }),
    },
  ],
  variants: [
    {
      name: 'default-unselected',
      label: '图片快筛 · default-unselected',
      props: { size: 'default', selected: false },
    },
    {
      name: 'default-selected',
      label: '图片快筛 · default-selected',
      props: { size: 'default', selected: true },
    },
    {
      name: 'large-unselected',
      label: '图片快筛 · large-unselected',
      props: { size: 'large', selected: false },
    },
    { name: 'large-selected', label: '图片快筛 · large-selected', props: { size: 'large', selected: true } },
  ],
})
