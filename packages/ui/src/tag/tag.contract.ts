import { z } from 'zod'
import { defineContract, tokenPathSchema } from '../contract/index.js'
import { tagMeta } from './tag.meta.js'

const VARIANTS = ['basic', 'solid', 'outline', 'dashed'] as const
const COLORS = ['green', 'red', 'blue', 'neutral'] as const
const SIZES = ['28', '24', '20', '18', '14', '18-compact', '24-search', '28-search'] as const

// 裁决 2：自定义色调——背景/描边/文字各取一个颜色类设计变量路径；bg 可省略（渐变场景背景改由
// 顶层 gradient 提供）。三个字段都用 tokenPathSchema('color') 校验，不接受任意字符串或错误类型
// 的路径（如把渐变路径传给 bg）。
const toneSchema = z.object({
  bg: tokenPathSchema('color').optional().meta({
    label: '背景色',
    description: '颜色类设计变量路径（如 "color.brand.default"）；传入顶层 gradient 时可省略',
  }),
  border: tokenPathSchema('color').optional().meta({
    label: '描边色',
    description: '颜色类设计变量路径；传入时渲染 0.5px 实线描边（与 outline/dashed 变体同一条 hairline）',
  }),
  text: tokenPathSchema('color').meta({ label: '文字色', description: '颜色类设计变量路径' }),
})

export const tagContract = defineContract({
  ...tagMeta,
  label: '标签',
  layer: 'ui',
  status: 'stable',
  summary: '行内文字标签，标注商品/菜谱的属性、状态、来源等信息',
  source: 'packages/ui/src/tag',
  props: z.object({
    shape:z.enum(['default','speech','image-corner']).optional().meta({label:'标签轮廓',description:'speech为促销角标，image-corner为图片角标6/1/6/1圆角'}),
    variant: z.enum(VARIANTS).optional().meta({
      label: '类型',
      description:
        'Figma variant「类型」：basic=浅底色（原「基本」），solid=主色填充（原「实心」），outline=透明+实线描边（原「空心(实线)」），dashed=透明+虚线描边（原「空心(虚线)」）；默认 basic。传入 tone/gradient 时不生效',
    }),
    color: z.enum(COLORS).optional().meta({
      label: '颜色',
      description: 'Figma variant「颜色」：green=绿色、red=红色、blue=蓝色、neutral=标准（原「标准」）；默认 green。传入 tone/gradient 时不生效',
    }),
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description: 'Figma variant「尺寸」，对应行高 28/24/20/18/14px；默认 24',
    }),
    pill: z.boolean().optional().meta({
      label: '圆角',
      description: 'Figma variant「圆角」：true=胶囊形；尺寸 24/18/14 胶囊比直角多 2px 水平内边距，28 不额外加宽',
    }),
    tone: toneSchema.optional().meta({
      label: '自定义色调',
      description:
        'Figma 未覆盖的一次性颜色组合（如促销栏的标签/券）：背景/描边/文字分别取一个颜色类设计变量路径，传入后覆盖 variant/color 预设。什么时候用预设、什么时候用自定义色调见 rules.md',
    }),
    gradient: tokenPathSchema('gradient').optional().meta({
      label: '自定义渐变背景',
      description: '渐变类设计变量路径；传入后背景改为该渐变，忽略 tone.bg/color 预设的纯色背景',
    }),
    children: z.custom<unknown>().meta({ label: '标签文字' }),
  }),
  variants: [
{name:'search-history',label:'搜索历史28',props:{size:'28-search',color:'neutral',children:'牛肉'}},{name:'search-corner',label:'搜索原稿 · search-corner',props:{"children":"端午节", "size": "18-compact", "shape": "image-corner", "variant": "solid", "color": "red"}},{name:'search-term',label:'搜索原稿 · search-term',props:{"children":"酸奶", "size": "24-search", "pill": true, "tone": {"bg": "search-field.term-bg", "text": "color.text.inverse"}}},
    { name: 'basic-green', label: '基本·绿色（默认）', props: { variant: 'basic', color: 'green', children: '自营' } },
    { name: 'solid-red', label: '实心·红色（促销/限时）', props: { variant: 'solid', color: 'red', children: '秒杀' } },
    { name: 'outline-blue', label: '空心实线·蓝色（预售/冷冻/进口）', props: { variant: 'outline', color: 'blue', children: '预售' } },
    { name: 'dashed-neutral', label: '空心虚线·标准', props: { variant: 'dashed', color: 'neutral', children: '标准' } },
    { name: 'pill', label: '胶囊形', props: { pill: true, children: '胶囊' } },
    {
      name: 'custom-tone',
      label: '自定义色调（促销栏满折标签示例）',
      props: { tone: { bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }, children: '满折' },
    },
    {
      name: 'custom-gradient',
      label: '自定义渐变（促销栏膨胀标签示例）',
      props: { gradient: 'promo-bar.surge-bg', tone: { border: 'promo-bar.surge-border', text: 'promo-bar.surge-text' }, children: '膨胀' },
    },
    { name: 'coupon-payment', label: '支付代金券20', props: { size: '20', children: '支付宝代金券', tone: { bg: 'color.status.info-subtle', text: 'color.status.info', border: 'color.status.info-border' } } },
  ],
})
