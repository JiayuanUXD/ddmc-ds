import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const categoryItemSchema = z.object({
  id: z.string().meta({ label: '分类 ID' }),
  label: z.string().meta({ label: '分类名' }),
})

export const promoGatherHeaderProps = z.object({
  searchPlaceholder: z.string().default('搜索促销商品').meta({ label: '搜索占位文案' }),
  cartBadge: badgeDataSchema.optional().meta({ label: '顶部购物车角标' }),
  promoTag: z.string().default('满折').meta({ label: '活动标签（如 满折 / 满减）' }),
  promoText: z.string().default('满3件立享8折，还差1件').meta({ label: '凑单进度文案' }),
  activeCategoryId: z.string().default('all').meta({ label: '当前激活分类 ID' }),
  categories: z.array(categoryItemSchema).meta({ label: '分类列表' }),
  categoriesExpanded: z.boolean().default(false).meta({
    label: '是否展开全部分类面板',
    description: '对应 Figma 25723:193474 展开态',
  }),
  activeSort: z.enum(['default', 'price', 'delivery']).default('default').meta({ label: '当前筛选排序' }),
})

export const promoGatherHeaderDef = blockDef({
  name: 'PromoGatherHeader',
  label: '满减凑单会场页头',
  version: '1.0.0',
  status: 'draft',
  summary: '满减/满折凑单会场顶部搜索栏、凑单门槛条、分类页签（含全部分类展开面板）与三级筛选栏',
  source: 'packages/blocks/src/promo-gather-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25723:193261' },
  props: promoGatherHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'searchPress', label: '点击搜索框' },
    { name: 'cartPress', label: '点击右上角购物车' },
    { name: 'categorySelect', label: '切换分类', payload: z.object({ id: z.string() }) },
    { name: 'expandToggle', label: '展开/收起全部分类' },
    { name: 'sortChange', label: '切换排序筛选', payload: z.object({ sort: z.enum(['default', 'price', 'delivery']) }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认收起',
      props: {
        cartBadge: { count: 10 },
        activeCategoryId: 'all',
        categoriesExpanded: false,
        categories: [
          { id: 'all', label: '全部' },
          { id: 'dairy', label: '乳品烘焙' },
          { id: 'frozen', label: '冻品面点' },
          { id: 'oil', label: '粮油调味' },
          { id: 'tea', label: '围炉煮茶' },
          { id: 'winter', label: '冬日养生' },
          { id: 'drink', label: '酒水饮料' },
          { id: 'hotpot', label: '火锅到家' },
        ],
      },
    },
    {
      name: 'expanded',
      label: '全部分类展开',
      props: {
        cartBadge: { count: 10 },
        activeCategoryId: 'oil',
        categoriesExpanded: true,
        categories: [
          { id: 'all', label: '全部' },
          { id: 'dairy', label: '乳品烘焙' },
          { id: 'frozen', label: '冻品面点' },
          { id: 'oil', label: '粮油调味' },
          { id: 'tea', label: '围炉煮茶' },
          { id: 'winter', label: '冬日养生' },
          { id: 'drink', label: '酒水饮料' },
          { id: 'hotpot', label: '火锅到家' },
        ],
      },
    },
    {
      // 空态：没有分类（`categories` 允许为空数组）
      name: 'empty',
      label: '无分类（空态）',
      props: { categories: [] },
    },
    {
      // 多状态：按价格排序（`activeSort` 枚举取值之一）
      name: 'sorted-by-price',
      label: '按价格排序',
      props: {
        promoTag: '满折',
        promoText: '满3件立享8折，还差1件',
        activeCategoryId: 'all',
        activeSort: 'price',
        categories: [
          { id: 'all', label: '全部' },
          { id: 'dairy', label: '乳品烘焙' },
          { id: 'frozen', label: '冻品面点' },
        ],
      },
    },
    {
      // 多状态：带购物车角标（真实页面 `full-discount` 的 `cartBadge` 绑定 `cartCount` 变量）
      name: 'with-cart-badge',
      label: '带购物车角标',
      props: {
        cartBadge: { count: 3 },
        promoTag: '满折',
        promoText: '满3件立享8折，还差1件',
        activeCategoryId: 'all',
        categories: [
          { id: 'all', label: '全部' },
          { id: 'dairy', label: '乳品烘焙' },
        ],
      },
    },
  ],
})
