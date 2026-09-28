import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { productCardMeta } from './product-card.meta.js'

export const productCardContract = defineContract({
  ...productCardMeta,
  label: '商品卡片',
  layer: 'biz',
  status: 'stable',
  summary: '电商最核心资产；支持单列、双列瀑布流、三列、泳道、新人专区多种布局，内置价格拆分、营销标签、榜单横幅与缺货遮罩',
  source: 'packages/biz/src/product-card',
  props: z.object({
    layout: z
      .enum(['single-col', 'double-col', 'three-col', 'swimlane', 'new-user'])
      .default('double-col')
      .meta({
        label: '布局类型',
        description: '卡片布局类型：single-col（单列）、double-col（双列）、three-col（三列）、swimlane（泳道）、new-user（新人专区）',
      }),
    image: z.string().meta({ label: '商品主图', description: '商品主图 URL' }),
    title: z.string().meta({ label: '商品标题', description: '商品标题文案' }),
    price: z.string().meta({ label: '商品售价', description: '售价字符串，如 "38.76"' }),
    unit: z.string().default('/份').meta({ label: '计价单位', description: '计量单位' }),
    originPrice: z.string().optional().meta({ label: '划线原价', description: '划线原价，如 "45.00"' }),
    benefitPoint: z.string().optional().meta({ label: '卖点利益点', description: '利益点卖点文案，如 "鲜甜多汁｜原产地直供"' }),
    orderCount: z.string().optional().meta({ label: '下单热度', description: '下单人数文案，如 "2.1万人已下单"' }),
    rankBanner: z.string().optional().meta({ label: '榜单横幅', description: '榜单横幅文案，如 "新鲜水果榜第1名"' }),
    star: z.boolean().default(false).meta({ label: '五星徽标', description: '是否显示五星品质徽标' }),
    outOfStock: z.boolean().default(false).meta({ label: '是否缺货', description: '是否缺货售罄' }),
    outOfStockText: z.string().default('缺货公告').meta({ label: '缺货提示', description: '缺货状态提示文案' }),
    cartBadge: z.number().optional().meta({ label: '加购角标', description: '购物车加购数量角标' }),
  }),
  callbacks: [
    { name: 'onPress', label: '卡片点击回调', description: '点击卡片整体触发' },
    { name: 'onCartPress', label: '加购点击回调', description: '点击加购按钮触发' },
  ],
  variants: [
    {
      name: 'double-col',
      label: '双列推荐',
      props: {
        layout: 'double-col',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
        title: '特选有机草莓 500g',
        price: '29.90',
        unit: '/盒',
        benefitPoint: '鲜甜多汁｜自然成熟',
        orderCount: '2.1万人已下单',
      },
    },
    {
      name: 'single-col',
      label: '单列搜索卡片',
      props: {
        layout: 'single-col',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
        title: '精选泰国金枕榴莲 1个装',
        price: '129.00',
        unit: '/个',
        star: true,
        orderCount: '5000+人已下单',
        rankBanner: '热卖榴莲榜第1名',
      },
    },
    {
      name: 'out-of-stock',
      label: '缺货售罄态',
      props: {
        layout: 'double-col',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
        title: '特选有机草莓 500g',
        price: '29.90',
        unit: '/盒',
        outOfStock: true,
        outOfStockText: '补货中',
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
    { name: 'out-of-stock', label: '缺货售罄态' },
  ],
})
