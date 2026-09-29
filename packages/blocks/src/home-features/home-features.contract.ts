// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/叮咚特色区/index.tsx`。
import { z } from 'zod'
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
  status: 'stable',
  summary: '首页品质之爱与特色金刚位横滑瓷片楼层，包含品牌特色标、天天赢免单入口和精选瓷片',
  source: 'packages/blocks/src/home-features',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeFeaturesProps,
  slots: ['content'],
  events: [
    { name: 'activityPress', label: '点击活动入口', payload: z.object({}) },
    { name: 'tilePress', label: '点击特色瓷片', payload: z.object({ label: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认叮咚特色',
      props: {
        activityText: '天天赢免单',
        tiles: [
          { label: '寻味中国', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=100' },
          { label: '有机汇', image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=100' },
          { label: '澳洲直达', image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=100' },
          { label: '配料干净', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=100' },
          { label: '减脂', image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=100' },
        ],
      },
    },
  ],
})
