// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/今日疯抢区/index.tsx`。
import { z } from 'zod'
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
  status: 'stable',
  summary: '首页今日疯抢营销楼层：包含倒计时场次、翻牌互动卡、横滑疯抢商品与专享价格标签',
  source: 'packages/blocks/src/home-today-frenzy',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: homeTodayFrenzyProps,
  slots: ['content'],
  events: [
    { name: 'moreClick', label: '点击更多/预告', payload: z.object({}) },
    { name: 'flipClick', label: '点击去翻牌', payload: z.object({}) },
    { name: 'productPress', label: '点击商品', payload: z.object({ price: z.string() }) },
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
          { image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200', price: '7.8', originalPrice: '16.9' },
          { image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=200', price: '12.8', originalPrice: '22.0' },
          { image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=200', price: '15.8', originalPrice: '28.0' },
        ],
      },
    },
  ],
})
