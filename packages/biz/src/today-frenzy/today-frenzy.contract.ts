import { z } from 'zod'
import { defineContract, placeholderImage } from '@ddmc-ds/ui/contracts'
import { todayFrenzyMeta } from './today-frenzy.meta.js'

const frenzyProductSchema = z.object({
  image: z.string().meta({ label: '商品主图', description: '商品主图图片 URL' }),
  brandImg: z.string().optional().meta({ label: '品牌图', description: '品牌 Logo 图标 URL' }),
  brand: z.string().optional().meta({ label: '品牌名', description: '品牌文字标签' }),
  price: z.string().meta({ label: '疯抢售价', description: '疯抢售价字符串，如 "5.8"' }),
  originalPrice: z.string().optional().meta({ label: '划线原价', description: '划线原价字符串，如 "26.9"' }),
  tagType: z.enum(['frenzy', 'promo-text', 'subsidy-text']).default('frenzy').meta({
    label: '价格标签类型',
    description: 'frenzy（渐变红疯抢价标签）、promo-text（粉底文字标签）、subsidy-text（红底文字标签）',
  }),
  tagText: z.string().optional().meta({ label: '标签文字', description: '文字标签展示文案，如“尝鲜价¥16.55”' }),
})

export const todayFrenzyContract = defineContract({
  ...todayFrenzyMeta,
  label: '今日疯抢',
  layer: 'biz',
  status: 'draft',
  summary: '首页今日疯抢特色专区，含模块标题、场次倒计时、翻牌入口及横向疯抢商品泳道',
  source: 'packages/biz/src/today-frenzy',
  props: z.object({
    session: z.string().default('14点场').meta({ label: '场次文案', description: '场次文案，如“14点场”' }),
    countdownHours: z.number().default(4).meta({ label: '倒计时小时', description: '倒计时小时数' }),
    countdownMinutes: z.number().default(45).meta({ label: '倒计时分钟', description: '倒计时分钟数' }),
    countdownSeconds: z.number().default(26).meta({ label: '倒计时秒数', description: '倒计时秒数' }),
    subtitle: z.string().default('金秋甜柚 低至¥2.8/个').meta({ label: '副标题预告', description: '右侧活动预告副标题文案' }),
    flipBalance: z.string().default('0.2').meta({ label: '翻牌余额', description: '翻牌余额文字' }),
    flipCount: z.number().default(3).meta({ label: '今日翻牌次数', description: '今日翻牌可用次数' }),
    products: z.array(frenzyProductSchema).default([]).meta({ label: '商品列表', description: '横向疯抢商品数组' }),
  }),
  callbacks: [
    { name: 'onMorePress', label: '更多点击回调', description: '点击右侧副标题/更多入口触发；无载荷（CONVENTIONS §2：次要点击目标用 on<Target>Press）' },
    { name: 'onFlipPress', label: '翻牌点击回调', description: '点击去翻牌按钮触发；无载荷' },
    {
      name: 'onSelect',
      label: '商品选中回调',
      description: '点击某个商品触发，载荷是被点商品在 products 里的下标 key（CONVENTIONS §2：一组条目里选中某一项用 onSelect）',
      payload: z.object({ key: z.string() }),
    },
  ],
  variants: [
    {
      name: 'default',
      label: '默认态',
      props: {
        session: '14点场',
        countdownHours: 4,
        countdownMinutes: 45,
        countdownSeconds: 26,
        subtitle: '金秋甜柚 低至¥2.8/个',
        flipCount: 3,
        products: [
          { image: placeholderImage('菠菜卷', 200, 200), price: '5.8', originalPrice: '26.9', tagType: 'frenzy' },
          { image: placeholderImage('沙拉', 200, 200), price: '16.55', tagType: 'promo-text', tagText: '尝鲜价¥16.55' },
          { image: placeholderImage('三明治', 200, 200), price: '99.9', tagType: 'subsidy-text', tagText: '补贴价¥99.9' },
        ],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
