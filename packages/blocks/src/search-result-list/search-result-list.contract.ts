import { z } from 'zod'
import { marketingTagSchema } from '@ddmc-ds/biz/contracts'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const brandFilterSchema = z.object({
  id: z.string().meta({ label: '品牌筛选项 id' }),
  label: z.string().meta({ label: '品牌名称' }),
  image: z.string().meta({ label: '品牌缩略图' }),
  badgeText: z.string().optional().meta({ label: '左上角角标', description: '如「端午节」「趋势」' }),
  badgeTone: z.enum(['error', 'warning']).optional().meta({ label: '角标色调' }),
})

const searchProductSchema = z.object({
  id: z.string().meta({ label: '商品 id' }),
  image: z.string().meta({ label: '商品主图' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '商品售价' }),
  unit: z.string().default('/份').meta({ label: '计价单位' }),
  originPrice: z.string().optional().meta({ label: '划线原价' }),
  benefitPoint: z.string().optional().meta({ label: '卖点利益点' }),
  mktTags: z.array(marketingTagSchema).default([]).meta({ label: '营销标签' }),
  orderCount: z.string().optional().meta({ label: '下单热度' }),
  rankBanner: z.string().optional().meta({ label: '榜单横幅' }),
  titleTags: z
    .array(z.enum(['frenzy', 'presale', 'new', 'trend', 'momSelect', 'dingdongPick', 'meiQiLin']))
    .optional()
    .meta({ label: '标题前标签' }),
  star: z.boolean().default(false).meta({ label: '五星徽标' }),
  outOfStock: z.boolean().default(false).meta({ label: '是否缺货' }),
})

const rankCardSchema = z.object({
  badge: z.string().default('人气榜').meta({ label: '榜单徽标' }),
  title: z.string().meta({ label: '榜单标题', description: '如「酸奶人气榜」「酸奶回购榜」' }),
  subtitle: z.string().optional().meta({ label: '副标题', description: '如「上榜回购3.9万」' }),
  ctaText: z.string().default('查看榜单').meta({ label: '操作按钮文案' }),
  images: z.array(z.string()).default([]).meta({ label: '上榜商品图列表' }),
})

export const searchResultListProps = z.object({
  layout: z.enum(['double-col', 'single-col']).default('double-col').meta({
    label: '商卡布局',
    description: 'double-col=双列商卡瀑布流；single-col=单列商卡列表',
  }),
  activeSort: z.enum(['default', 'sales', 'price']).default('default').meta({
    label: '当前排序',
    description: 'default=综合，sales=销量，price=价格',
  }),
  selectedBrandId: z.string().default('').meta({ label: '选中的品牌筛选 id' }),
  brands: z.array(brandFilterSchema).default([]).meta({ label: '品牌筛选卡片列表' }),
  promoPrefix: z.string().default('点击筛选').meta({ label: '促销筛选前缀文案' }),
  promoHighlight: z.string().default('促销活动').meta({ label: '促销筛选高亮文案' }),
  promoSuffix: z.string().default('商品').meta({ label: '促销筛选后缀文案' }),
  promoActive: z.boolean().default(false).meta({ label: '促销筛选是否激活' }),
  products: z.array(searchProductSchema).default([]).meta({ label: '商品列表' }),
  rankCard: rankCardSchema.optional().meta({ label: '穿插的人气榜单卡片' }),
})

const DEMO_BRANDS = [
  { id: 'ambient', label: '常温/箱装', image: placeholderImage('箱装', 100, 100) },
  { id: 'yoplait', label: '优诺', image: placeholderImage('优诺', 100, 100) },
  { id: 'simplylove', label: '简爱', image: placeholderImage('简爱', 100, 100), badgeText: '端午节', badgeTone: 'error' as const },
  { id: 'bright', label: '光明', image: placeholderImage('光明', 100, 100) },
  { id: 'beihai', label: '北海牧场', image: placeholderImage('北海', 100, 100), badgeText: '趋势', badgeTone: 'warning' as const },
]

const DEMO_PRODUCTS = [
  {
    id: 'sp1',
    image: placeholderImage('特仑苏酸奶', 300, 300),
    title: '特仑苏风味酸奶 原味 115g/瓶',
    price: '38.76',
    unit: '/份',
    benefitPoint: '利益点｜利益点｜利益点',
    mktTags: [
      { type: 'green' as const, text: '明日送达' },
      { type: 'save' as const, text: '省1.8元' },
    ],
    orderCount: '2.1万人已下单',
    rankBanner: '酸奶热卖榜第1名',
    titleTags: ['frenzy' as const, 'new' as const],
    star: true,
    outOfStock: false,
  },
  {
    id: 'sp2',
    image: placeholderImage('光明如实', 300, 300),
    title: '光明如实酸奶单杯装 135g*1',
    price: '8.76',
    unit: '/份',
    benefitPoint: '0添加蔗糖｜控糖良伴｜赠蜂蜜',
    mktTags: [
      { type: 'green' as const, text: '明日送达' },
      { type: 'save' as const, text: '省1.8元' },
    ],
    orderCount: '2.1万人已下单',
    rankBanner: '控糖酸奶榜第1名',
    titleTags: ['new' as const],
    star: false,
    outOfStock: false,
  },
  {
    id: 'sp3',
    image: placeholderImage('简爱0蔗糖', 300, 300),
    title: '【健康轻食】简爱0蔗糖发酵乳 135g/杯',
    price: '38.76',
    unit: '/份',
    benefitPoint: '纯净配料｜零蔗糖',
    mktTags: [
      { type: 'green' as const, text: '明日送达' },
      { type: 'save' as const, text: '省1.8元' },
    ],
    orderCount: '2.1万人已下单',
    titleTags: ['new' as const],
    star: true,
    outOfStock: false,
  },
]

export const searchResultListDef = blockDef({
  name: 'SearchResultList',
  label: '搜索结果列表',
  version: '1.0.0',
  status: 'draft',
  summary: '搜索结果页主体：综合/销量/价格排序栏、品牌图文筛选行、促销筛选条、单双列商品卡片与穿插人气榜卡片',
  source: 'packages/blocks/src/search-result-list',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:91092' },
  props: searchResultListProps,
  slots: ['content'],
  events: [
    {
      name: 'sortChange',
      label: '切换排序方式',
      payload: z.object({ sort: z.enum(['default', 'sales', 'price']).meta({ label: '排序键' }) }),
    },
    {
      name: 'brandSelect',
      label: '选择品牌筛选',
      payload: z.object({ id: z.string().meta({ label: '品牌 id' }) }),
    },
    { name: 'promoFilterPress', label: '点击促销筛选条' },
    {
      name: 'cardPress',
      label: '点击商品卡片',
      payload: z.object({ id: z.string().meta({ label: '商品 id' }) }),
    },
    {
      name: 'add',
      label: '点击加入购物车',
      payload: z.object({ id: z.string().meta({ label: '商品 id' }) }),
    },
    { name: 'rankPress', label: '点击穿插人气榜卡片' },
  ] as const,
  variants: [
    {
      name: 'double-col',
      label: '双列商卡（搜索-结果页/双列商卡）',
      props: {
        layout: 'double-col',
        activeSort: 'default',
        selectedBrandId: 'simplylove',
        brands: DEMO_BRANDS,
        products: DEMO_PRODUCTS.slice(0, 2),
        rankCard: {
          badge: '人气榜',
          title: '酸奶人气榜',
          subtitle: '上榜回购3.9万',
          ctaText: '查看榜单',
          images: [placeholderImage('父爱配方', 200, 200)],
        },
      },
    },
    {
      name: 'single-col',
      label: '单列商卡（搜索-结果页/单列商卡）',
      props: {
        layout: 'single-col',
        activeSort: 'default',
        selectedBrandId: 'simplylove',
        brands: DEMO_BRANDS,
        products: DEMO_PRODUCTS.slice(0, 2),
        rankCard: {
          badge: '人气榜',
          title: '酸奶回购榜',
          ctaText: '查看榜单',
          images: [
            placeholderImage('父爱配方', 160, 160),
            placeholderImage('光明如实', 160, 160),
            placeholderImage('简爱', 120, 120),
          ],
        },
      },
    },
  ],
})

export default searchResultListDef
