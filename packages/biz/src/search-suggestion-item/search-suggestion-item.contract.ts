import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { searchSuggestionItemMeta } from './search-suggestion-item.meta.js'
export const searchSuggestionItemContract = defineContract({
  ...searchSuggestionItemMeta,
  label: '搜索联想条目',
  layer: 'biz',
  status: 'draft',
  summary: '搜索联想条目，按叮咚既有基础组件和语义变量组合',
  source: 'packages/biz/src/search-suggestion-item',
  props: z.object({
    kind: z.enum(['query', 'category']).optional().meta({ label: '条目类型' }),
    size: z.enum(['default', 'large']).optional().meta({ label: '文字尺寸' }),
    prefix: z.string().optional().meta({ label: '匹配前文' }),
    keyword: z.string().optional().meta({ label: '匹配词' }),
    suffix: z.string().optional().meta({ label: '匹配后文' }),
    image: z.string().optional().meta({ label: '分类图片' }),
    categoryTitle: z.string().optional().meta({ label: '分类名称' }),
    description: z.string().optional().meta({ label: '分类说明' }),
  }),
  callbacks: [
    {
      name: 'onSelect',
      label: '选择搜索词',
      payload: z.object({ keyword: z.string().meta({ label: '关键词' }) }),
    },
  ],
  variants: [
    {
      name: 'query-default',
      label: '搜索联想条目 · query-default',
      props: { kind: 'query', size: 'default' },
    },
    { name: 'query-large', label: '搜索联想条目 · query-large', props: { kind: 'query', size: 'large' } },
    {
      name: 'category-default',
      label: '搜索联想条目 · category-default',
      props: { kind: 'category', size: 'default' },
    },
    {
      name: 'category-large',
      label: '搜索联想条目 · category-large',
      props: { kind: 'category', size: 'large' },
    },
  ],
})
