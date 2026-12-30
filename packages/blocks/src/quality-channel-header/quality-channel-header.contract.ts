import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const topicItemSchema = z.object({
  id: z.string().meta({ label: '频道主题 ID' }),
  label: z.string().meta({ label: '主题名称' }),
  image: z.string().meta({ label: '主题图标图 URL' }),
})

export const qualityChannelHeaderProps = z.object({
  title: z.string().default('叮咚买菜 品质之爱').meta({ label: '频道主标题' }),
  activeTopicId: z.string().default('organic').meta({ label: '当前激活主题 ID' }),
  collapsed: z.boolean().optional().meta({ label: '上滑后', description: '显式传入 false 为首屏、true 为上滑后的页头；省略时跟随页面滚动。' }),
  cartCount: z.number().int().nonnegative().default(0).meta({ label: '购物车商品数' }),
  topics: z.array(topicItemSchema).meta({ label: '顶部横向主题卡片' }),
  embedded: z.boolean().optional().meta({ label: '嵌入首页频道' }),
})

const sampleTopic = { id: 'organic', label: '有机汇', image: placeholderImage('有机汇', 96, 96) }

export const qualityChannelHeaderDef = blockDef({
  name: 'QualityChannelHeader',
  label: '品质之爱频道页头',
  version: '1.0.0',
  status: 'draft',
  summary: '品质之爱频道页头，品牌头图、返回、搜索、购物车及一级图文主题。v13.x 仅支持浅色。',
  source: 'packages/blocks/src/quality-channel-header',
  figma: { file: 'lcSmcl6cIywyLdfegvwEhl', node: '1338:2124' },
  props: qualityChannelHeaderProps,
  slots: ['header', 'content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'sharePress', label: '旧版分享事件' },
    { name: 'searchPress', label: '点击搜索' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'topicSelect', label: '切换频道主题', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    { name: 'default', label: '首屏 · 选中', props: { activeTopicId: 'organic', topics: [sampleTopic], collapsed: false } },
    { name: 'unselected', label: '首屏 · 未选中', props: { activeTopicId: '', topics: [sampleTopic], collapsed: false } },
    { name: 'collapsed', label: '上滑后 · 选中', props: { activeTopicId: 'organic', topics: [sampleTopic], collapsed: true } },
    { name: 'collapsed-unselected', label: '上滑后 · 未选中', props: { activeTopicId: '', topics: [sampleTopic], collapsed: true } },
  ],
})
