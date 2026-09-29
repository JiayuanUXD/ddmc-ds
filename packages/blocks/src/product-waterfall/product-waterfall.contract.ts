import { z } from 'zod'
import { marketingTagSchema } from '@ddmc-ds/biz/contracts'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 营销标签 schema 直接复用 @ddmc-ds/biz 的 ProductCard 契约里的那一个（同一个 zod 实例，不重新声明
// 一份枚举——两份枚举以后一定会漂移；做法与 coupon-list 复用 CouponCard 契约字段一致）。
export { marketingTagSchema }

export const waterfallProductSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().optional().default('/份').meta({ label: '计量单位' }),
  benefitPoint: z.string().optional().meta({ label: '卖点利益点' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  mktTags: z.array(marketingTagSchema).optional().default([]).meta({ label: '营销标签' }),
  originPrice: z.string().optional().meta({ label: '划线原价' }),
  orderCount: z.string().optional().meta({ label: '下单人数' }),
  rankBanner: z.string().optional().meta({ label: '榜单横幅' }),
  star: z.boolean().optional().meta({ label: '五星徽标' }),
  outOfStock: z.boolean().optional().meta({ label: '是否缺货' }),
})

export const productWaterfallProps = z.object({
  products: z.array(waterfallProductSchema).min(1).meta({ label: '瀑布流商品列表' }),
})

export const productWaterfallDef = blockDef({
  name: 'ProductWaterfall',
  label: '双列商品瀑布流',
  version: '1.0.0',
  status: 'draft',
  summary: '首页双列交错瀑布流商品列表，支持商品卡片点击与加购事件',
  source: 'packages/blocks/src/product-waterfall',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19356:26329' },
  props: productWaterfallProps,
  slots: ['content'],
  events: [
    { name: 'cardPress', label: '点击商品卡片', payload: z.object({ id: z.string() }) },
    { name: 'add', label: '点击加购', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认双列瀑布流',
      props: {
        products: [
          {
            id: '1',
            title: '叮咚自产 鲜嫩茼蒿 300g',
            price: '5.90',
            unit: '/把',
            benefitPoint: '叮咚基地｜当日采摘',
            image: placeholderImage('茼蒿', 300, 300),
            mktTags: [{ type: 'green', text: '今日达' }],
          },
          {
            id: '2',
            title: '乳山 鲜活带壳生蚝 6只',
            price: '29.90',
            unit: '/盒',
            benefitPoint: '乳山产地｜全批次检测',
            image: placeholderImage('生蚝', 300, 300),
            mktTags: [{ type: 'low-price', text: '近14天低价' }],
          },
        ],
      },
    },
  ],
})
