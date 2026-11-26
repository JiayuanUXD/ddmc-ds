import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { titleTagMeta } from './title-tag.meta.js'

const TYPES = ['frenzy', 'presale', 'new', 'trend', 'momSelect', 'dingdongPick', 'meiQiLin'] as const
const SIZES = ['small', 'large'] as const

export const titleTagContract = defineContract({
  ...titleTagMeta,
  label: '标题前标签',
  layer: 'ui',
  status: 'draft',
  summary: '商品标题前的彩色业务标签（疯抢/预售等），颜色和文字业务锁定、不可分离；新品在夜间仍使用浅色样式',
  source: 'packages/ui/src/title-tag',
  props: z.object({
    type: z.enum(TYPES).meta({
      label: '类型',
      description:
        '业务类型，决定颜色和文字，两者锁定不可分离：frenzy=疯抢、presale=预售、new=新品（固定浅色）、trend=趋势、momSelect=宝妈严选、dingdongPick=叮咚心选、meiQiLin=美麒麟',
    }),
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description: 'small=商品卡片（10px），large=商品详情页（12px）；默认 small',
    }),
  }),
  variants: [
    { name: 'frenzy', label: '疯抢', props: { type: 'frenzy' } },
    { name: 'presale', label: '预售', props: { type: 'presale' } },
    { name: 'new', label: '新品', props: { type: 'new' } },
    { name: 'trend', label: '趋势', props: { type: 'trend' } },
    { name: 'mom-select', label: '宝妈严选', props: { type: 'momSelect' } },
    { name: 'dingdong-pick', label: '叮咚心选', props: { type: 'dingdongPick' } },
    { name: 'mei-qi-lin', label: '美麒麟', props: { type: 'meiQiLin' } },
    { name: 'large', label: '大尺寸（商详页）', props: { type: 'dingdongPick', size: 'large' } },
  ],
})
