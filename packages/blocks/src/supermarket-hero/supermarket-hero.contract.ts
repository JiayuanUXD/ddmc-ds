import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const supermarketSlideSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  background: z.string().meta({ label: '氛围背景图 URL' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品图 URL' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().optional().default('/份').meta({ label: '计量单位' }),
  originPrice: z.string().optional().meta({ label: '划线原价' }),
  outOfStock: z.boolean().optional().meta({ label: '是否缺货' }),
})

export const supermarketHeroProps = z.object({
  slides: z.array(supermarketSlideSchema).min(1).meta({ label: '轮播内容', description: '一张氛围背景对应一张小商卡' }),
  variant: z.enum(['default', 'banner']).optional().meta({ label: '样式', description: 'banner=首页频道紧凑横幅（不含底部悬浮小商卡）' }),
  autoplay: z.boolean().optional().default(true).meta({ label: '自动轮播', description: '系统开了「减弱动态效果」时不自动轮播' }),
  autoplayInterval: z.number().int().positive().optional().default(5000).meta({ label: '自动轮播间隔（毫秒）' }),
})

const slide = (id: string, title: string, price: string, extra: { originPrice?: string; outOfStock?: boolean } = {}) => ({
  id,
  background: placeholderImage(`${title}背景`, 390, 320),
  title,
  image: placeholderImage(title, 120, 120),
  price,
  ...extra,
})

export const supermarketHeroDef = blockDef({
  name: 'SupermarketHero',
  label: '超市头图轮播',
  version: '1.0.0',
  status: 'draft',
  summary: '氛围背景与小商卡联动的头图轮播：自动轮播、手势滑动，点小商卡也能切换',
  source: 'packages/blocks/src/supermarket-hero',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '27004:54865' },
  props: supermarketHeroProps,
  slots: ['content'],
  events: [
    { name: 'cardPress', label: '点击当前小商卡', payload: z.object({ id: z.string() }) },
    { name: 'add', label: '点击加购', payload: z.object({ id: z.string() }) },
    { name: 'remind', label: '缺货商品点到货提醒', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '两张轮播',
      props: {
        autoplay: false,
        slides: [slide('melon', '叮咚V5 HPP 鲜榨特小凤西瓜汁750ml', '24.9'), slide('pomelo', '叮咚V5金银花粉柚汁 柚子复合果汁饮料', '19.9', { originPrice: '30.8' })],
      },
    },
    {
      name: 'single',
      label: '只有一张（不轮播）',
      props: { autoplay: false, slides: [slide('melon', '叮咚V5 HPP 鲜榨特小凤西瓜汁750ml', '24.9')] },
    },
    {
      name: 'out-of-stock',
      label: '缺货（异常）',
      props: { autoplay: false, slides: [slide('melon', '叮咚V5 HPP 鲜榨特小凤西瓜汁750ml', '24.9', { outOfStock: true })] },
    },
  ],
})
