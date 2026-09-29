// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/商品瀑布流/index.tsx`。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const marketingTagSchema = z.object({
  type: z.enum([
    '绿色底',
    '粉红底',
    '橙色底',
    '蓝色底',
    '省',
    '折',
    '绿卡返现',
    '近N天低价',
    '疯抢专享价',
  ]).meta({ label: '标签类型' }),
  text: z.string().optional().meta({ label: '标签文案' }),
})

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
  status: 'stable',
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
            image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300',
            mktTags: [{ type: '绿色底', text: '今日达' }],
          },
          {
            id: '2',
            title: '乳山 鲜活带壳生蚝 6只',
            price: '29.90',
            unit: '/盒',
            benefitPoint: '乳山产地｜全批次检测',
            image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=300',
            mktTags: [{ type: '近N天低价', text: '近14天低价' }],
          },
        ],
      },
    },
  ],
})
