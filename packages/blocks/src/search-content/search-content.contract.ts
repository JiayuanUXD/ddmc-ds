import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'
import { cartItemSchema } from '../cart-item-group/cart-item-group.contract.js'
import {
  searchProductSchema,
  searchViewSchema,
  searchPayload,
  sortSchema,
  cartUpdateSchema,
  detailPayload,
  quantitiesSchema,
} from '../search-model.js'
const topicSchema = z.object({
  title: z.string().meta({ label: '话题标题' }),
  image: z.string().meta({ label: '话题图' }),
  keyword: z.string().meta({ label: '点击搜索词' }),
  price: z.string().optional().meta({ label: '价格' }),
  heat: z.string().optional().meta({ label: '热度' }),
})
const boardSchema = z.object({
  key: z.string().meta({ label: '榜单标识' }),
  title: z.string().meta({ label: '榜单标题' }),
  background: z.string().meta({ label: '装饰底图' }),
  backgroundStyle: z.enum(['image', 'ranking']).default('image').meta({ label: '背景结构' }),
  showMore: z.boolean().default(true).meta({ label: '显示更多入口' }),
  items: z.array(topicSchema).meta({ label: '榜单条目' }),
})
export const searchContentDef = blockDef({
  name: 'SearchContent',
  label: '搜索内容区',
  version: '1.0.0',
  status: 'draft',
  summary: '搜索历史、联想、商品混排及无结果/纠错状态，组合现有搜索与商品组件',
  source: 'packages/blocks/src/search-content',
  slots: ['content'],
  props: z.object({
    view: searchViewSchema.default('discovery').meta({ label: '页面状态' }),
    keyword: z.string().default('').meta({ label: '搜索词' }),
    layout: z.enum(['grid', 'list']).default('grid').meta({ label: '商品排布' }),
    size: z.enum(['default', 'large']).default('default').meta({ label: '文字尺寸' }),
    products: z.array(searchProductSchema).meta({ label: '商品数据' }),
    promotionProducts: z.array(searchProductSchema).default([]).meta({ label: '活动商品' }),
    rankProducts: z.array(searchProductSchema).default([]).meta({ label: '榜单商品' }),
    boards: z.array(boardSchema).default([]).meta({ label: '发现页榜单' }),
    history: z.array(z.string()).default([]).meta({ label: '搜索历史' }),
    historyExpanded: z.boolean().default(false).meta({ label: '展开搜索历史' }),
    discovery: z.array(z.string()).default([]).meta({ label: '搜索发现词' }),
    discoveryOffset: z.number().default(0).meta({ label: '换一换组号' }),
    suggestions: z.array(z.string()).default([]).meta({ label: '联想词' }),
    sort: sortSchema.meta({ label: '排序' }),
    selectedFilters: z.array(z.string()).default([]).meta({ label: '选中的品牌' }),
    promotionOnly: z.boolean().default(false).meta({ label: '只看活动' }),
    cartItems: z.array(cartItemSchema).nullable().optional().meta({ label: '当前购物车' }),
    initialCart: z.array(cartItemSchema).default([]).meta({ label: '初始购物车' }),
    quantities: quantitiesSchema.default({}).meta({ label: '各商品件数' }),
  }),
  events: [
    { name: 'search', label: '选词搜索', payload: searchPayload },
    { name: 'clearHistory', label: '清空历史' },
    {
      name: 'historyExpansionChange',
      label: '展开或收起搜索历史',
      payload: z.object({ expanded: z.boolean().meta({ label: '是否展开' }) }),
    },
    { name: 'refreshDiscovery', label: '更换发现词' },
    { name: 'add', label: '加购', payload: cartUpdateSchema },
    { name: 'productPress', label: '商品详情', payload: detailPayload },
  ] as const,
  variants: [
    {
      name: 'discovery',
      label: '搜索发现',
      props: { products: [], sort: { key: 'relevance', order: 'default' } },
    },
    {
      name: 'suggestions',
      label: '搜索联想',
      props: {
        view: 'suggestions',
        keyword: '酸奶',
        products: [],
        sort: { key: 'relevance', order: 'default' },
      },
    },
    {
      name: 'results',
      label: '搜索结果',
      props: { view: 'results', keyword: '酸奶', products: [], sort: { key: 'relevance', order: 'default' } },
    },
    {
      // 空态：搜索无结果（搜索页真实状态 `empty` 的 view 与关键词）
      name: 'empty',
      label: '无结果（空态）',
      props: { view: 'empty', keyword: '丑土豆', products: [], sort: { key: 'relevance', order: 'default' } },
    },
    {
      // 多状态：无结果 + 胶囊词推荐（搜索页真实状态 `empty-tags`）
      name: 'empty-tags',
      label: '无结果 · 胶囊词',
      props: { view: 'empty-tags', keyword: '丑土豆', products: [], sort: { key: 'relevance', order: 'default' } },
    },
    {
      // 异常：结果很少（搜索页真实状态 `few`，楼层只取前两项；商品取 `search.products` 的前两项）
      name: 'few',
      label: '少结果（只显示前两项）',
      props: {
        view: 'few',
        keyword: '枝枝 美…',
        products: [
          {
            id: 'yogurt-1',
            image: placeholderImage('酸奶', 200, 200),
            title: '特仑苏风味酸奶 原味 115g/瓶',
            price: '38.76',
            unit: '/份',
            benefitPoint: '利益点｜利益点｜利益点',
            mktTags: [
              { type: 'green', text: '明日送达' },
              { type: 'save', text: '1.8元' },
            ],
            titleTags: ['frenzy'],
            orderCount: '2.1万人已下单',
            sales: 21000,
            brand: 'terunsu',
            rankBanner: 'xxx类型xxxx榜第1名',
            promotion: true,
            star: true,
          },
          {
            id: 'yogurt-2',
            image: placeholderImage('酸奶', 200, 200),
            title: '光明如实酸奶单杯装 135g*1',
            price: '8.76',
            unit: '/份',
            benefitPoint: '0添加蔗糖｜控糖良伴｜赠蜂蜜',
            mktTags: [
              { type: 'green', text: '明日送达' },
              { type: 'save', text: '1.8元' },
            ],
            titleTags: ['new'],
            orderCount: '2.1万人已下单',
            sales: 19300,
            brand: 'guangming',
            rankBanner: 'xxx类型xxxx榜第1名',
            promotion: false,
            star: false,
          },
        ],
        sort: { key: 'relevance', order: 'default' },
      },
    },
  ],
})
