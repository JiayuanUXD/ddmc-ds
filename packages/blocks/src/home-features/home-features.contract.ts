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
    { name: 'activityPress', label: '点击活动入口' },
    { name: 'tilePress', label: '点击特色瓷片', payload: z.object({ key: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认叮咚特色',
      props: {
        activityText: '天天赢免单',
        tiles: [
          { label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) },
          { label: '有机汇', image: placeholderImage('有机汇', 100, 100) },
          { label: '澳洲直达', image: placeholderImage('澳洲直达', 100, 100) },
          { label: '配料干净', image: placeholderImage('配料干净', 100, 100) },
          { label: '减脂', image: placeholderImage('减脂', 100, 100) },
        ],
      },
    },
    {
      // 边界：只有一个瓷片（真实数据 `home.features.tiles` 的第一项）
      name: 'single-tile',
      label: '单个瓷片',
      props: {
        activityText: '天天赢免单',
        tiles: [{ label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) }],
      },
    },
    {
      // 多状态：三个瓷片（真实数据的前三项）
      name: 'three-tiles',
      label: '三个瓷片',
      props: {
        activityText: '天天赢免单',
        tiles: [
          { label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) },
          { label: '有机汇', image: placeholderImage('有机汇', 100, 100) },
          { label: '澳洲直达', image: placeholderImage('澳洲直达', 100, 100) },
        ],
      },
    },
    {
      // 多状态：不传 activityText，用契约默认文案
      name: 'no-activity-text',
      label: '无活动文案（用默认）',
      props: {
        tiles: [
          { label: '寻味中国', image: placeholderImage('寻味中国', 100, 100) },
          { label: '有机汇', image: placeholderImage('有机汇', 100, 100) },
          { label: '澳洲直达', image: placeholderImage('澳洲直达', 100, 100) },
          { label: '配料干净', image: placeholderImage('配料干净', 100, 100) },
          { label: '减脂', image: placeholderImage('减脂', 100, 100) },
        ],
      },
    },
  ],
})
