import { z } from 'zod'
import { defineContract, placeholderImage } from '@ddmc-ds/ui/contracts'
import { dingdongFeaturesMeta } from './dingdong-features.meta.js'

const tileSchema = z.object({
  label: z.string().meta({ label: '瓷片标题', description: '功能瓷片标题文字（衬线宋体）' }),
  image: z.string().meta({ label: '商品图', description: '瓷片展示的商品图片 URL' }),
})

export const dingdongFeaturesContract = defineContract({
  ...dingdongFeaturesMeta,
  label: '叮咚特色',
  layer: 'biz',
  status: 'draft',
  summary: '首页叮咚特色品质之爱模块，含品质之爱 Logo 标题、活动入口按钮及横向功能磁贴列表',
  source: 'packages/biz/src/dingdong-features',
  props: z.object({
    activityText: z.string().default('天天赢免单').meta({ label: '活动文字', description: '右侧活动入口文案' }),
    tiles: z.array(tileSchema).meta({ label: '瓷片列表', description: '横向功能磁贴数组' }),
  }),
  callbacks: [
    { name: 'onTitlePress', label: '进入品质之爱频道' },
    { name: 'onActivityPress', label: '活动入口点击回调', description: '点击右侧活动入口按钮触发；无载荷' },
    {
      name: 'onSelect',
      label: '瓷片选中回调',
      description: '点击某个瓷片时触发，载荷是该瓷片的 key（即 label；CONVENTIONS §2：一组条目里选中某一项用 onSelect）',
      payload: z.object({ key: z.string() }),
    },
  ],
  variants: [
    { name: 'default', label: '单个特色瓷片', props: { tiles: [{ label: '有机汇', image: placeholderImage('有机汇', 120, 120) }] } },
    { name: 'brand-title', label: '品牌标题', props: { tiles: [] } },
    { name: 'activity', label: '活动入口', props: { activityText: '天天赢免单', tiles: [] } },
  ],
  states: [
    { name: 'default', label: '单个特色瓷片' },
  ],
})
