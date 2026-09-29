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
    { name: 'onActivityPress', label: '活动入口点击回调', description: '点击右侧活动入口按钮触发；无载荷' },
    {
      name: 'onSelect',
      label: '瓷片选中回调',
      description: '点击某个瓷片时触发，载荷是该瓷片的 key（即 label；CONVENTIONS §2：一组条目里选中某一项用 onSelect）',
      payload: z.object({ key: z.string() }),
    },
  ],
  variants: [
    {
      name: 'default',
      label: '默认态',
      props: {
        activityText: '天天赢免单',
        tiles: [
          { label: '有机蔬菜', image: placeholderImage('有机蔬菜', 120, 120) },
          { label: '黑猪鲜肉', image: placeholderImage('黑猪鲜肉', 120, 120) },
          { label: '深海鱼虾', image: placeholderImage('深海鱼虾', 120, 120) },
          { label: '时令鲜果', image: placeholderImage('时令鲜果', 120, 120) },
        ],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
