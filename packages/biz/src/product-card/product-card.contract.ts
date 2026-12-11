import { z } from 'zod'
import { badgeDataSchema, defineContract, placeholderImage } from '@ddmc-ds/ui/contracts'
import { productCardMeta } from './product-card.meta.js'

/** 营销标签数据（阶段 4–5 修复波 Track 3，I2）：枚举值用英文标识（总体方案 D8「代码用英文，中文作显示名」），
 * 中文只出现在渲染那一处（`SEGMENT_TAG_CHAR`）与 `$description` 里。
 * `product-waterfall` 楼层复用同一个 schema（经 `@ddmc-ds/biz/contracts`），不各自再声明一份枚举。 */
export const marketingTagSchema = z.object({
  type: z
    .enum(['green', 'pink', 'orange', 'blue', 'save', 'discount', 'green-card-cashback', 'low-price', 'frenzy-price'])
    .meta({
      label: '标签类型',
      description:
        'green=绿色底、pink=粉红底、orange=橙色底、blue=蓝色底（单色底标签）；save=「省」分段标签、discount=「折」分段标签；green-card-cashback=绿卡返现；low-price=近 N 天低价；frenzy-price=疯抢专享价',
    }),
  text: z.string().optional().meta({ label: '标签文案', description: '标签内文字，如“省3元”' }),
})

export const productCardContract = defineContract({
  ...productCardMeta,
  label: '商品卡片',
  layer: 'biz',
  status: 'draft',
  summary: '电商最核心资产；支持单列、双列瀑布流、三列、泳道、新人专区多种布局，内置价格拆分、营销标签、榜单横幅与缺货遮罩',
  source: 'packages/biz/src/product-card',
  props: z.object({
    cartAction: z.enum(['cart', 'grab']).optional().meta({ label: '购买操作', description: 'grab使用公共Button展示抢购操作，cart沿用加购图标' }),
    imageBadges:z.object({topImage:z.string().optional().meta({label:'右上角标底图'}),topText:z.string().optional().meta({label:'右上角标文案'}),bottomImage:z.string().optional().meta({label:'左下角标底图'}),bottomValue:z.string().optional().meta({label:'左下角标数值'}),bottomUnit:z.string().optional().meta({label:'左下角标单位'})}).optional().meta({label:'商品图角标'}),

    textSize: z.enum(['default','large']).optional().meta({label:'标题字号',description:'单/双列搜索大字版16/18；默认14/16不变'}),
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
    mktTags: z.array(marketingTagSchema).default([]).meta({ label: '营销标签', description: '营销标签数组，最多展示 3 个' }),
    orderCount: z.string().optional().meta({ label: '下单热度', description: '下单人数文案，如 "2.1万人已下单"' }),
    rankBanner: z.string().optional().meta({ label: '榜单横幅', description: '榜单横幅文案，如 "新鲜水果榜第1名"' }),
    titleLines:z.number().int().min(1).max(3).optional().meta({label:'标题最大行数'}),
  rankTag: z.string().optional().meta({ label: '榜单标签', description: '金色纯文字榜单标签，如 "水产海鲜榜 第1名"（Figma An7YbG0EWIpL2ha3r1Wd0B 4079:54295）' }),
    recommendReason: z.string().optional().meta({ label: '推荐理由', description: '推荐理由文案，如 "免费宰杀｜高蛋白｜干净无沙"' }),
    titleTags: z
      .array(z.enum(['frenzy', 'presale', 'new', 'trend', 'momSelect', 'dingdongPick', 'meiQiLin']))
      .optional()
      .meta({ label: '标题前标签', description: '标题前的业务标签，取值与 ui TitleTag 的 type 一致：frenzy=疯抢、presale=预售、new=新品、trend=趋势、momSelect=宝妈严选、dingdongPick=叮咚心选、meiQiLin=美麒麟' }),
    star: z.boolean().default(false).meta({ label: '五星徽标', description: '是否显示五星品质徽标' }),
    outOfStock: z.boolean().default(false).meta({ label: '是否缺货', description: '是否缺货售罄' }),
    outOfStockText: z.string().default('缺货公告').meta({ label: '缺货提示', description: '缺货状态提示文案' }),
    badge: badgeDataSchema.optional().meta({ label: '加购角标', description: '加购角标数据（CONVENTIONS §7：与 Badge 共用的数据形状）' }),
  }),
  callbacks: [
    {
      name: 'onPress',
      label: '卡片点击回调',
      description: '点击卡片整体触发，载荷是被点商品',
      payload: z.object({ title: z.string(), price: z.string() }),
    },
    {
      name: 'onCartPress',
      label: '加购点击回调',
      description: '点击加购按钮触发，载荷是被加购的商品',
      payload: z.object({ title: z.string(), price: z.string() }),
    },
  ],
  variants: [
    {
      name: 'double-col',
      label: '双列推荐',
      props: {
        layout: 'double-col',
        image: placeholderImage('特选有机草莓', 400, 400),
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
        image: placeholderImage('金枕榴莲', 400, 400),
        title: '精选泰国金枕榴莲 1个装',
        price: '129.00',
        unit: '/个',
        star: true,
        orderCount: '5000+人已下单',
        rankBanner: '热卖榴莲榜第1名',
        rankTag: '水产海鲜榜 第1名',
        recommendReason: '果肉细腻｜香甜无核',
        titleTags: ['new', 'frenzy'],
      },
    },
    {
      name: 'out-of-stock',
      label: '缺货售罄态',
      props: {
        layout: 'double-col',
        image: placeholderImage('特选有机草莓', 400, 400),
        title: '特选有机草莓 500g',
        price: '29.90',
        unit: '/盒',
        outOfStock: true,
        outOfStockText: '补货中',
      },
    },
    {
      name: 'three-col',
      label: '三列推荐',
      props: {
        layout: 'three-col',
        image: placeholderImage('赣南脐橙', 300, 300),
        title: '赣南脐橙 2.5kg',
        price: '39.90',
        unit: '/箱',
        mktTags: [{ type: 'orange', text: '限时特价' }],
      },
    },
    {
      name: 'swimlane',
      label: '泳道卡片',
      props: {
        layout: 'swimlane',
        image: placeholderImage('日日鲜牛奶', 300, 300),
        title: '日日鲜冷藏鲜牛奶 950ml',
        price: '12.80',
        unit: '/瓶',
        originPrice: '16.90',
        mktTags: [{ type: 'blue', text: '首单特惠' }],
      },
    },
    {
      name: 'new-user',
      label: '新人专区',
      props: {
        layout: 'new-user',
        image: placeholderImage('崇明生态草莓', 300, 300),
        title: '崇明生态草莓 500g 精装盒',
        price: '29.90',
        unit: '/盒',
        benefitPoint: '鲜甜多汁｜自然成熟',
        mktTags: [{ type: 'green', text: '明日送达' }],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
    { name: 'out-of-stock', label: '缺货售罄态' },
  ],
})
