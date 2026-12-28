import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { searchBarMeta } from './search-bar.meta.js'

export const searchBarContract = defineContract({
  ...searchBarMeta,
  label: '搜索栏',
  layer: 'biz',
  status: 'draft',
  summary: '首页顶部搜索入口，含 AI 快捷入口、扫码按钮、滚动推荐热词与搜索提交按钮',
  source: 'packages/biz/src/search-bar',
  props: z.object({
    hotword: z.string().default('有机鸡蛋').meta({ label: '推荐热词', description: '搜索框内展示的推荐热词' }),
    showAi: z.boolean().default(true).meta({ label: '展示AI入口', description: '是否展示左侧 AI 快捷入口' }),
    buttonTone: z.enum(['default', 'brand']).optional().meta({ label: '按钮配色', description: 'default=深色按钮；brand=品牌绿按钮（首页改版）' }),
  }),
  callbacks: [
    {
      name: 'onSearch',
      label: '搜索回调',
      description: '点击搜索按钮触发，载荷是提交的关键词',
      payload: z.object({ keyword: z.string() }),
    },
    { name: 'onScanPress', label: '扫码回调', description: '点击扫码图标触发；无载荷' },
    { name: 'onAiPress', label: 'AI入口点击回调', description: '点击 AI 助手图标触发；无载荷' },
  ],
  variants: [
    {
      name: 'default',
      label: '默认态（含 AI 入口）',
      props: {
        hotword: '有机鸡蛋',
        showAi: true,
      },
    },
    {
      name: 'without-ai',
      label: '无 AI 入口',
      props: {
        hotword: '日日鲜草莓',
        showAi: false,
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
