import { z } from 'zod'
import { blockDef } from '../define.js'

export const searchSuggestListProps = z.object({
  query: z.string().default('酸奶').meta({ label: '当前输入关键词', description: '用于联想条目中的品牌绿高亮匹配' }),
  quickTitle: z.string().default('猜你想搜').meta({ label: '顶部快捷词标题' }),
  quickTags: z.array(z.string()).default([]).meta({ label: '猜你想搜快捷词' }),
  suggestions: z.array(z.string()).default([]).meta({ label: '联想词列表' }),
})

export const searchSuggestListDef = blockDef({
  name: 'SearchSuggestList',
  label: '搜索联想列表',
  version: '1.0.0',
  status: 'draft',
  summary: '搜索输入态的「猜你想搜」快捷胶囊行与关键词高亮联想列表',
  source: 'packages/blocks/src/search-suggest-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:91059' },
  props: searchSuggestListProps,
  slots: ['content'],
  events: [
    {
      name: 'quickTagPress',
      label: '点击猜你想搜词',
      payload: z.object({ keyword: z.string().meta({ label: '关键词' }) }),
    },
    {
      name: 'suggestPress',
      label: '点击联想词',
      payload: z.object({ keyword: z.string().meta({ label: '关键词' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '默认联想列表（酸奶）',
      props: {
        query: '酸奶',
        quickTitle: '猜你想搜',
        quickTags: ['草莓', '鲈鱼', '小番茄', '黄金苹果', '西瓜'],
        suggestions: ['高钙酸奶', '鲜酸奶', '日日鲜🥛酸奶', '酸奶整箱', '光明鲜酸奶', '脱脂酸奶'],
      },
    },
  ],
})

export default searchSuggestListDef
