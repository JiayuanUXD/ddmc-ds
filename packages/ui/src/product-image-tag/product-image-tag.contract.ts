import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { productImageTagMeta } from './product-image-tag.meta.js'

const TONES = ['pink', 'orange', 'yellow', 'green', 'red', 'gray'] as const

export const productImageTagContract = defineContract({
  ...productImageTagMeta,
  label: '商品图标签-单',
  layer: 'ui',
  status: 'stable',
  summary: '叠加在商品图片上的单个颜色底标签（角标、浮层文字）',
  source: 'packages/ui/src/product-image-tag',
  props: z.object({
    tone: z.enum(TONES).meta({
      label: '色调',
      description:
        '1:1 对应 ddds「商品图标签-单」的 6 个「类型」变体：pink=粉红底（促销/抢购）、orange=橙色底（特色/买过）、yellow=黄色底（活动/奖励）、green=绿色底（自营/新鲜），以上四个是纯色底+白字；red=白底红字、gray=白底灰字，这两个是白底+对应色描边',
    }),
    children: z.custom<unknown>().meta({ label: '标签文字' }),
  }),
  variants: [
    { name: 'pink', label: '粉红底（促销/抢购/紧迫）', props: { tone: 'pink', children: '限时抢' } },
    { name: 'orange', label: '橙色底（特色/买过）', props: { tone: 'orange', children: '买过' } },
    { name: 'yellow', label: '黄色底（活动/奖励）', props: { tone: 'yellow', children: '领奖励' } },
    { name: 'green', label: '绿色底（自营/新鲜）', props: { tone: 'green', children: '自营' } },
    { name: 'red', label: '白底红字（次要状态标注）', props: { tone: 'red', children: '预售中' } },
    { name: 'gray', label: '白底灰字（中性状态：下架/售罄）', props: { tone: 'gray', children: '已售罄' } },
  ],
})
