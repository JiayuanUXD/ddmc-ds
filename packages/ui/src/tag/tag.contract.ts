import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const VARIANTS = ['basic', 'solid', 'outline', 'dashed'] as const
const COLORS = ['green', 'red', 'blue', 'neutral'] as const
const SIZES = ['28', '24', '18', '14'] as const

export const tagContract = defineContract({
  name: 'Tag',
  label: '标签',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '行内文字标签，标注商品/菜谱的属性、状态、来源等信息',
  props: z.object({
    variant: z.enum(VARIANTS).optional().meta({
      label: '类型',
      description: 'Figma variant「类型」：basic=浅底色（原「基本」），solid=主色填充（原「实心」），outline=透明+实线描边（原「空心(实线)」），dashed=透明+虚线描边（原「空心(虚线)」）；默认 basic',
    }),
    color: z.enum(COLORS).optional().meta({
      label: '颜色',
      description: 'Figma variant「颜色」：green=绿色、red=红色、blue=蓝色、neutral=标准（原「标准」）；默认 green',
    }),
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description: 'Figma variant「尺寸」，对应行高 28/24/18/14px；默认 24',
    }),
    pill: z.boolean().optional().meta({
      label: '圆角',
      description: 'Figma variant「圆角」：true=胶囊形；尺寸 24/18/14 胶囊比直角多 2px 水平内边距，28 不额外加宽',
    }),
    children: z.custom<unknown>().meta({ label: '标签文字' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    { name: 'basic-green', label: '基本·绿色（默认）', props: { variant: 'basic', color: 'green', children: '自营' } },
    { name: 'solid-red', label: '实心·红色（促销/限时）', props: { variant: 'solid', color: 'red', children: '秒杀' } },
    { name: 'outline-blue', label: '空心实线·蓝色（预售/冷冻/进口）', props: { variant: 'outline', color: 'blue', children: '预售' } },
    { name: 'dashed-neutral', label: '空心虚线·标准', props: { variant: 'dashed', color: 'neutral', children: '标准' } },
    { name: 'pill', label: '胶囊形', props: { pill: true, children: '胶囊' } },
  ],
})
