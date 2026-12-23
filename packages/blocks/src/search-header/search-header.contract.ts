import { z } from 'zod'
import { searchAppearanceSchema } from '../search-appearance.js'
import { blockDef } from '../define.js'
import { cartItemSchema } from '../cart-item-group/cart-item-group.contract.js'
import {
  searchViewSchema,
  searchPayload,
  filterSchema,
  sortSchema,
  quantitiesSchema,
} from '../search-model.js'
export const searchHeaderDef = blockDef({
  name: 'SearchHeader',
  label: '搜索页头',
  version: '1.0.0',
  status: 'draft',
  summary: '搜索类别页签、输入、排序和图片快筛；回调由页面配置接真实动作',
  source: 'packages/blocks/src/search-header',
  slots: ['header', 'content'],
  props: z.object({
    appearance: searchAppearanceSchema.default('plain').meta({label:'搜索头部样式'}),
    headerImage: z.string().optional().meta({label:'活动头图地址',description:'业务图可覆盖默认设计示例图，与骨架共用同一值'}),
    campaignLabel: z.string().default('冰淇淋囤货活动').meta({label:'活动名称'}),
    videoSrc: z.string().optional().meta({label:'穹顶视频地址',description:'有真实媒体源时显示音量操作；不传则展示原稿静态素材'}),
    view: searchViewSchema.default('discovery').meta({ label: '页面状态' }),
    keyword: z.string().default('').meta({ label: '搜索词' }),
    layout: z.enum(['grid', 'list']).default('grid').meta({ label: '商品排布' }),
    size: z.enum(['default', 'large']).default('default').meta({ label: '文字尺寸' }),
    sort: sortSchema.meta({ label: '排序' }),
    filters: z.array(filterSchema).default([]).meta({ label: '快筛项' }),
    selectedFilters: z.array(z.string()).default([]).meta({ label: '选中的快筛' }),
    promotionOnly: z.boolean().default(false).meta({ label: '只看活动' }),
    history: z.array(z.string()).default([]).meta({ label: '搜索历史' }),
    cartCount: z.number().default(0).meta({ label: '购物车件数' }),
    cartItems: z.array(cartItemSchema).nullable().optional().meta({ label: '当前购物车' }),
    initialCart: z.array(cartItemSchema).default([]).meta({ label: '初始购物车' }),
    quantities: quantitiesSchema.default({}).meta({ label: '各商品件数' }),
  }),
  events: [
    {name:'campaignPress',label:'进入穹顶活动'},
    { name: 'search', label: '提交搜索', payload: searchPayload },
    {
      name: 'keywordChange',
      label: '输入变化',
      payload: z.object({
        keyword: z.string().meta({ label: '搜索词' }),
        view: searchViewSchema.meta({ label: '页面状态' }),
      }),
    },
    { name: 'back', label: '返回搜索发现' },
    {
      name: 'layoutChange',
      label: '切换商品排布',
      payload: z.object({ layout: z.enum(['grid', 'list']).meta({ label: '排布' }) }),
    },
    { name: 'sortChange', label: '排序变化', payload: sortSchema },
    {
      name: 'filterChange',
      label: '快筛变化',
      payload: z.object({ selected: z.array(z.string()).meta({ label: '选中项' }) }),
    },
    {
      name: 'promotionChange',
      label: '活动筛选变化',
      payload: z.object({ active: z.boolean().meta({ label: '是否开启' }) }),
    },
    {
      name: 'cartPress',
      label: '打开购物车',
      payload: z.object({ items: z.array(cartItemSchema).meta({ label: '当前商品' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'discovery',
      label: '搜索发现头部',
      props: { view: 'discovery', sort: { key: 'relevance', order: 'default' } },
    },
    {
      name: 'results',
      label: '搜索结果头部',
      props: { view: 'results', keyword: '酸奶', sort: { key: 'relevance', order: 'default' } },
    },
    {
      name: 'mixed',
      label: '带快筛和活动',
      props: { view: 'mixed', keyword: '酸奶', sort: { key: 'relevance', order: 'default' } },
    },
    {
      // 空态：搜索无结果（搜索页真实状态 `empty` 的 view 与关键词）
      name: 'empty',
      label: '无结果头部（空态）',
      props: { view: 'empty', keyword: '丑土豆', sort: { key: 'relevance', order: 'default' } },
    },
    {
      // 异常：拼音纠错（搜索页真实状态 `corrected` 的 view 与关键词）
      name: 'corrected',
      label: '拼音纠错头部（异常）',
      props: { view: 'corrected', keyword: 'niurou', sort: { key: 'relevance', order: 'default' } },
    },
    {
      // 多状态：单列结果（搜索页真实状态 `list`）
      name: 'list',
      label: '单列结果头部',
      props: { view: 'results', keyword: '酸奶', layout: 'list', sort: { key: 'relevance', order: 'default' } },
    },
    {name:'dome',label:'穹顶头部',props:{appearance:'dome',view:'mixed',keyword:'酸奶',sort:{key:'relevance',order:'default'}}},
    {name:'campaign-light',label:'浅色活动头图',props:{appearance:'campaign-light',view:'mixed',keyword:'酸奶',sort:{key:'relevance',order:'default'}}},
    {name:'campaign-dark',label:'深色活动头图',props:{appearance:'campaign-dark',view:'mixed',keyword:'酸奶',sort:{key:'relevance',order:'default'}}},
  ],
})
