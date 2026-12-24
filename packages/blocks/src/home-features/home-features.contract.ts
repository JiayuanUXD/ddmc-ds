import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const featureTileSchema = z.object({
  label: z.string().meta({ label: '瓷片标题' }),
  image: z.string().meta({ label: '商品图片 URL' }),
})

export const homeFeaturesProps = z.object({
  activityText: z.string().optional().default('天天赢免单').meta({ label: '活动入口文案' }),
  tiles: z.array(featureTileSchema).min(1).meta({ label: '特色瓷片列表' }),
})

export const homeFeaturesDef = blockDef({
  name: 'HomeFeatures',
  label: '首页叮咚特色楼层',
  version: '1.0.0',
  status: 'draft',
  summary: '首页品质之爱与特色金刚位横滑瓷片楼层，包含品牌特色标、天天赢免单入口和精选瓷片',
  source: 'packages/blocks/src/home-features',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeFeaturesProps,
  slots: ['content'],
  events: [
    { name: 'titlePress', label: '点击品质之爱品牌标题' },
    { name: 'activityPress', label: '点击活动入口' },
    { name: 'tilePress', label: '点击特色瓷片', payload: z.object({ key: z.string() }) },
  ],
  variants: [
    { name: 'default', label: '单个特色瓷片', props: { tiles: [{ label: '有机汇', image: placeholderImage('有机汇', 100, 100) }] } },
    { name: 'brand-title', label: '品牌标题', props: { tiles: [{ label: '有机汇', image: placeholderImage('有机汇', 100, 100) }] } },
    { name: 'activity', label: '活动入口', props: { activityText: '天天赢免单', tiles: [{ label: '有机汇', image: placeholderImage('有机汇', 100, 100) }] } },
  ],
})
