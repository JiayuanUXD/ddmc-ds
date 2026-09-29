import { z } from 'zod'
import { blockDef } from '../define.js'

export const subCategoryItemSchema = z.object({
  id: z.string().meta({ label: '二级分类 ID' }),
  name: z.string().meta({ label: '二级分类名称' }),
})

export const categoryProductItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
  originPrice: z.string().optional().meta({ label: '划线原价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
  image: z.string().meta({ label: '商品主图' }),
  benefitPoint: z.string().optional().meta({ label: '利益点卖点' }),
  orderCount: z.string().optional().meta({ label: '销量热度' }),
  star: z.boolean().optional().meta({ label: '五星好评' }),
  outOfStock: z.boolean().optional().meta({ label: '是否缺货' }),
})

export const categoryViewProps = z.object({
  subCategories: z.array(subCategoryItemSchema).meta({ label: '二级分类列表' }),
  activeSubCategoryId: z.string().meta({ label: '当前选中的二级分类 ID' }),
  subTags: z.array(z.string()).default([]).meta({ label: '三级分类标签列表' }),
  activeSubTag: z.string().optional().meta({ label: '当前选中的三级标签' }),
  sort: z.enum(['default', 'sales', 'price']).default('default').meta({ label: '当前排序方式' }),
  products: z.array(categoryProductItemSchema).meta({ label: '商品列表' }),
})

export const subCategoryChangePayload = z.object({
  id: z.string().meta({ label: '二级分类 ID' }),
  name: z.string().meta({ label: '二级分类名称' }),
})

export const subTagChangePayload = z.object({
  tag: z.string().meta({ label: '选中的三级标签' }),
})

export const sortChangePayload = z.object({
  sort: z.string().meta({ label: '选中的排序类型' }),
})

export const productPressPayload = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
})

export const cartAddPayload = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
})

export const categoryViewDef = blockDef({
  name: 'CategoryView',
  label: '分类主视图',
  version: '1.0.0',
  status: 'draft',
  summary: '分类页核心双列级联视图：左侧二级类目导航，右侧三级胶囊筛选与商品单列流',
  source: 'packages/blocks/src/category-view',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '19364:84030' },
  props: categoryViewProps,
  slots: ['content'],
  events: [
    { name: 'subCategoryChange', label: '切换二级分类', payload: subCategoryChangePayload },
    { name: 'subTagChange', label: '切换三级标签', payload: subTagChangePayload },
    { name: 'sortChange', label: '切换排序', payload: sortChangePayload },
    { name: 'productPress', label: '点击商品', payload: productPressPayload },
    { name: 'cartAdd', label: '加购商品', payload: cartAddPayload },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '标准分类视图',
      props: {
        activeSubCategoryId: 'fresh',
        subCategories: [
          { id: 'rec', name: '推荐' },
          { id: 'fresh', name: '新品' },
          { id: 'live', name: '活鲜' },
          { id: 'crab', name: '虾蟹' },
          { id: 'shell', name: '贝类' },
          { id: 'fish', name: '鱼类' },
        ],
        subTags: ['全部', '崇明好菜', '绿叶蔬菜', '根茎菌菇'],
        activeSubTag: '全部',
        sort: 'default',
        products: [
          {
            id: 'p1',
            title: '上海崇明本地茼蒿 200g',
            price: '6.90',
            unit: '/份',
            image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300',
            benefitPoint: '新鲜采摘｜无农残认证',
            orderCount: '2.1万人已下单',
          },
          {
            id: 'p2',
            title: '大连鲜活生蚝 6颗/盒',
            price: '29.90',
            unit: '/盒',
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300',
            benefitPoint: '鲜活直达｜高蛋白低脂',
            originPrice: '35.00',
            star: true,
          },
        ],
      },
    },
  ],
})
