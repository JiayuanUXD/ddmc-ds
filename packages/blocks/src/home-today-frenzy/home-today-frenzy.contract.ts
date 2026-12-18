import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const frenzyProductSchema = z.object({
  image: z.string().meta({ label: '商品图片 URL' }),
  brandImg: z.string().optional().meta({ label: '品牌标图片 URL' }),
  brand: z.string().optional().meta({ label: '品牌文案' }),
  price: z.string().meta({ label: '抢购价' }),
  originalPrice: z.string().optional().meta({ label: '划线原价' }),
  tagType: z.enum(['frenzy', 'promo-text', 'subsidy-text']).optional().meta({ label: '价格标签类型' }),
  tagText: z.string().optional().meta({ label: '价格标签文案' }),
})

export const homeTodayFrenzyProps = z.object({
  session: z.string().default('14点场').meta({ label: '抢购场次' }),
  countdownHours: z.number().int().optional().default(4).meta({ label: '倒计时小时' }),
  countdownMinutes: z.number().int().optional().default(45).meta({ label: '倒计时分钟' }),
  countdownSeconds: z.number().int().optional().default(26).meta({ label: '倒计时秒数' }),
  subtitle: z.string().optional().default('金秋甜柚 低至¥2.8/个').meta({ label: '右侧副标题' }),
  flipCount: z.number().int().optional().default(3).meta({ label: '翻牌剩余次数' }),
  products: z.array(frenzyProductSchema).min(1).meta({ label: '疯抢商品列表' }),
})

export const homeTodayFrenzyDef = blockDef({
  name: 'HomeTodayFrenzy',
  label: '首页今日疯抢楼层',
  version: '1.0.0',
  status: 'draft',
  summary: '首页今日疯抢营销楼层：包含倒计时场次、翻牌互动卡、横滑疯抢商品与专享价格标签',
  source: 'packages/blocks/src/home-today-frenzy',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeTodayFrenzyProps,
  slots: ['content'],
  events: [
    { name: 'morePress', label: '点击更多/预告' },
    { name: 'flipPress', label: '点击去翻牌' },
    { name: 'select', label: '选中商品', payload: z.object({ key: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认今日疯抢',
      props: {
        session: '14点场',
        countdownHours: 4,
        countdownMinutes: 45,
        countdownSeconds: 26,
        subtitle: '金秋甜柚 低至¥2.8/个',
        flipCount: 3,
        products: [
          { image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' },
          { image: placeholderImage('沙拉', 200, 200), price: '12.8', originalPrice: '22.0' },
          { image: placeholderImage('三明治', 200, 200), price: '15.8', originalPrice: '28.0' },
        ],
      },
    },
    {
      // 边界：只有一个商品（真实数据 `home.todayFrenzy.products` 的第一项）
      name: 'single-product',
      label: '单个商品',
      props: {
        session: '14点场',
        countdownHours: 4,
        countdownMinutes: 45,
        countdownSeconds: 26,
        subtitle: '金秋甜柚 低至¥2.8/个',
        flipCount: 3,
        products: [{ image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' }],
      },
    },
    {
      // 多状态：倒计时接近结束（时、分都是 0）
      name: 'last-minute',
      label: '倒计时接近结束',
      props: {
        session: '14点场',
        countdownHours: 0,
        countdownMinutes: 0,
        countdownSeconds: 30,
        subtitle: '金秋甜柚 低至¥2.8/个',
        flipCount: 3,
        products: [
          { image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' },
          { image: placeholderImage('沙拉', 200, 200), price: '12.8', originalPrice: '22.0' },
          { image: placeholderImage('三明治', 200, 200), price: '15.8', originalPrice: '28.0' },
        ],
      },
    },
    {
      // 多状态：不传 subtitle，用契约默认文案
      name: 'no-subtitle',
      label: '无副标题（用默认文案）',
      props: {
        session: '14点场',
        countdownHours: 4,
        countdownMinutes: 45,
        countdownSeconds: 26,
        flipCount: 3,
        products: [
          { image: placeholderImage('菠菜卷', 200, 200), price: '7.8', originalPrice: '16.9' },
          { image: placeholderImage('沙拉', 200, 200), price: '12.8', originalPrice: '22.0' },
          { image: placeholderImage('三明治', 200, 200), price: '15.8', originalPrice: '28.0' },
        ],
      },
    },
  ],
})
