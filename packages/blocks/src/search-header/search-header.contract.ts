import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const searchHeaderProps = z.object({
  mode: z.enum(['entry', 'result']).default('entry').meta({
    label: '头部模式',
    description: 'entry=搜索浮层与联想态（含「搜商品/问AI」页签与大搜索框）；result=搜索结果态（单行关键词胶囊+购物车+单双列切换）',
  }),
  activeTab: z.enum(['goods', 'ai']).default('goods').meta({
    label: '当前页签',
    description: 'entry 模式下生效：goods=搜商品，ai=问AI',
  }),
  aiBadgeText: z.string().default('一问即答').meta({
    label: 'AI角标文案',
    description: 'entry 模式下「问AI」右侧的角标文案',
  }),
  keyword: z.string().default('').meta({
    label: '当前关键词',
    description: '联想态输入框文字，或结果态搜索框里的关键词胶囊文字',
  }),
  placeholder: z.string().default('酸奶').meta({
    label: '占位热词',
    description: '关键词为空时显示的默认搜索词',
  }),
  placeholderTag: z.string().optional().meta({
    label: '占位词标签',
    description: '浮层态占位热词右侧的绿色短标签（如「0添加」）',
  }),
  showVoice: z.boolean().default(true).meta({
    label: '显示语音入口',
    description: 'entry 模式下关键词为空时是否显示右侧麦克风图标',
  }),
  cartBadge: badgeDataSchema.optional().meta({
    label: '购物车角标',
    description: '右上角购物车图标的数字角标',
  }),
  resultLayout: z.enum(['double-col', 'single-col']).default('double-col').meta({
    label: '结果列表布局',
    description: 'result 模式下右上角视图切换图标当前对应的布局：double-col=双列，single-col=单列',
  }),
})

export const searchHeaderDef = blockDef({
  name: 'SearchHeader',
  label: '搜索页头部',
  version: '1.0.0',
  status: 'draft',
  summary: '搜索页顶部导航与搜索栏：支持浮层/联想态（搜商品/问AI页签+搜索框）与结果态（关键词胶囊+购物车角标+单双列切换）',
  source: 'packages/blocks/src/search-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:91243' },
  props: searchHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    {
      name: 'tabChange',
      label: '切换搜商品/问AI',
      payload: z.object({ tab: z.enum(['goods', 'ai']).meta({ label: '目标页签' }) }),
    },
    { name: 'cartPress', label: '点击购物车' },
    {
      name: 'search',
      label: '提交搜索',
      payload: z.object({ keyword: z.string().meta({ label: '搜索词' }) }),
    },
    { name: 'inputPress', label: '点击搜索框' },
    { name: 'clear', label: '清空关键词' },
    {
      name: 'layoutToggle',
      label: '切换单双列布局',
      payload: z.object({ layout: z.enum(['double-col', 'single-col']).meta({ label: '切换后的布局' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'entry',
      label: '浮层态（空输入带热词标签）',
      props: { mode: 'entry', activeTab: 'goods', keyword: '', placeholder: '酸奶', placeholderTag: '0添加', showVoice: true },
    },
    {
      name: 'suggest',
      label: '联想态（已输入关键词）',
      props: { mode: 'entry', activeTab: 'goods', keyword: '酸奶', placeholder: '酸奶', showVoice: false },
    },
    {
      name: 'result',
      label: '结果态（关键词胶囊与视图切换）',
      props: { mode: 'result', keyword: '酸奶', cartBadge: { count: 10 }, resultLayout: 'double-col' },
    },
  ],
})

export default searchHeaderDef
