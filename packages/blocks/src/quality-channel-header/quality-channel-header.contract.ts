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
  topics: z.array(topicItemSchema).meta({ label: '顶部横向主题卡片' }),
})

export const qualityChannelHeaderDef = blockDef({
  name: 'QualityChannelHeader',
  label: '品质之爱频道页头',
  version: '1.0.0',
  status: 'draft',
  summary: '品质之爱频道顶部深绿标题栏与横向图文主题切换栏（推荐 / 寻味中国 / 有机汇 / 低GI / 配料干净 / 减脂）',
  source: 'packages/blocks/src/quality-channel-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:23339' },
  props: qualityChannelHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'sharePress', label: '点击分享' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'topicSelect', label: '切换频道主题', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（有机汇）',
      props: {
        title: '叮咚买菜 品质之爱',
        activeTopicId: 'organic',
        topics: [
          { id: 'rec', label: '推荐', image: placeholderImage('推荐', 96, 96) },
          { id: 'china', label: '寻味中国', image: placeholderImage('寻味', 96, 96) },
          { id: 'organic', label: '有机汇', image: placeholderImage('有机', 96, 96) },
          { id: 'lowgi', label: '低GI', image: placeholderImage('低GI', 96, 96) },
          { id: 'clean', label: '配料干净', image: placeholderImage('干净', 96, 96) },
          { id: 'slim', label: '减脂', image: placeholderImage('减脂', 96, 96) },
        ],
      },
    },
  ],
})
