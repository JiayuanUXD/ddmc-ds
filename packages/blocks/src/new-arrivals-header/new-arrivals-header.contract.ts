import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const heroNewSchema = z.object({
  id: z.string().meta({ label: '新品 ID' }),
  image: z.string().meta({ label: '大图 URL' }),
  avatar: z.string().optional().meta({ label: '口碑气泡头像 URL' }),
  quoteIcon: z.enum(['top']).optional().meta({ label: '气泡前置图标', description: 'top=榜单 TOP 徽标' }),
  quote: z.string().meta({ label: '口碑金句气泡' }),
  title: z.string().meta({ label: '商品标题' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
  originPrice: z.string().optional().meta({ label: '原价' }),
})

const trialItemSchema = z.object({
  id: z.string().meta({ label: '试吃 ID' }),
  image: z.string().meta({ label: '商品图 URL' }),
  title: z.string().meta({ label: '商品名称' }),
  originPrice: z.string().meta({ label: '参考价' }),
})

const navTabSchema = z.object({
  key: z.string().meta({ label: '页签键' }),
  label: z.string().meta({ label: '页签名称' }),
})

export const newArrivalsHeaderProps = z.object({
  title: z.string().default('新品·时令').meta({ label: '页面标题' }),
  heroItems: z.array(heroNewSchema).meta({ label: '顶部主推新品横滑卡' }),
  trialSchedule: z.string().default('每周三、五上新').meta({ label: '0元试吃上新节奏' }),
  trialItems: z.array(trialItemSchema).meta({ label: '0元试吃商品列表' }),
  activeTab: z.string().default('new').meta({ label: '当前激活新品页签' }),
  tabs: z.array(navTabSchema).meta({ label: '新品分组页签' }),
  subFilters: z.array(navTabSchema).optional().meta({ label: '新品二级筛选胶囊' }),
  activeSubFilter: z.string().optional().meta({ label: '当前激活二级筛选' }),
  embedded: z.boolean().optional().meta({ label: '嵌入首页频道' }),
  compact: z.boolean().optional().meta({ label: '仅保留分组页签' }),
})

export const newArrivalsHeaderDef = blockDef({
  name: 'NewArrivalsHeader',
  label: '新品时令会场页头',
  version: '1.0.0',
  status: 'draft',
  summary: '新品·时令频道顶部主推新品大图卡、0元试吃报名专区以及下方三栏新品页签条',
  source: 'packages/blocks/src/new-arrivals-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:79093' },
  props: newArrivalsHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'sharePress', label: '点击分享' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'heroAdd', label: '点击主推新品加购', payload: z.object({ id: z.string() }) },
    { name: 'trialApply', label: '点击0元试吃报名', payload: z.object({ id: z.string() }) },
    { name: 'tabChange', label: '切换新品页签', payload: z.object({ key: z.string() }) },
    { name: 'subFilterChange', label: '切换新品二级筛选', payload: z.object({ key: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        title: '新品·时令',
        heroItems: [
          {
            id: 'na-h1',
            image: placeholderImage('鲜牛奶', 420, 240),
            quote: '“肠胃亲和好吸收”',
            title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
            price: '12.8',
            unit: '/份',
            originPrice: '14.76',
          },
          {
            id: 'na-h2',
            image: placeholderImage('生蚝', 420, 240),
            quote: 'TOP 鲜活人气榜第1名',
            title: '鲜活有机乳山净化生蚝 280g',
            price: '12.8',
            unit: '/份',
            originPrice: '16.90',
          },
        ],
        trialItems: [
          { id: 'tr-1', image: placeholderImage('酸奶', 120, 120), title: '希腊风味酸奶', originPrice: '10.9' },
          { id: 'tr-2', image: placeholderImage('紫薯包', 120, 120), title: '紫薯萌包', originPrice: '10.9' },
          { id: 'tr-3', image: placeholderImage('黄瓜', 120, 120), title: '有机小黄瓜', originPrice: '10.9' },
          { id: 'tr-4', image: placeholderImage('荞麦面', 120, 120), title: '低GI荞麦面', originPrice: '10.9' },
        ],
        activeTab: 'new',
        tabs: [
          { key: 'new', label: '新品推荐' },
          { key: 'season', label: '11月正当时' },
          { key: 'quality', label: '品质上新' },
        ],
      },
    },
    {
      // 空态：主推、试用与页签都为空（三项都允许为空数组）
      name: 'empty',
      label: '空主推与试用（空态）',
      props: { title: '新品·时令', heroItems: [], trialItems: [], activeTab: 'new', tabs: [] },
    },
    {
      // 边界：只有一个主推商品（真实数据 `new-arrivals.heroItems` 的第一项）
      name: 'single-hero',
      label: '单个主推商品',
      props: {
        title: '新品·时令',
        heroItems: [
          { id: 'na-h1', image: placeholderImage('鲜牛奶', 300, 300), quote: '“肠胃亲和好吸收”', title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒', price: '12.8', unit: '/份', originPrice: '14.76' },
        ],
        trialItems: [{ id: 'tr-1', image: placeholderImage('酸奶', 200, 200), title: '希腊风味酸奶', originPrice: '10.9' }],
        activeTab: 'new',
        tabs: [{ key: 'new', label: '新品推荐' }],
      },
    },
    {
      // 多状态：切到「11月正当时」页签（真实页面 `new-arrivals` 的 `activeTab` 变量取值之一）
      name: 'season-tab',
      label: '11月正当时页签',
      props: {
        title: '新品·时令',
        heroItems: [
          { id: 'na-h2', image: placeholderImage('生蚝', 300, 300), quote: 'TOP 鲜活人气榜第1名', title: '鲜活有机乳山净化生蚝 280g', price: '12.8', unit: '/份', originPrice: '16.90' },
        ],
        trialItems: [{ id: 'tr-2', image: placeholderImage('紫薯包', 200, 200), title: '紫薯萌包', originPrice: '10.9' }],
        activeTab: 'season',
        tabs: [
          { key: 'new', label: '新品推荐' },
          { key: 'season', label: '11月正当时' },
        ],
      },
    },
  ],
})
