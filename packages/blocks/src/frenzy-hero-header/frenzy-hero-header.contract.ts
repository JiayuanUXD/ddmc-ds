import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { frenzyDealListDef } from '../frenzy-deal-list/frenzy-deal-list.contract.js'
import { frenzyMindPriceDef } from '../frenzy-mind-price/frenzy-mind-price.contract.js'
import { blockDef } from '../define.js'

const flashItemSchema = z.object({
  id: z.string().meta({ label: '疯抢商品 ID' }),
  image: z.string().meta({ label: '商品图 URL' }),
  title: z.string().meta({ label: '商品标题' }),
  hint: z.string().meta({ label: '省钱提示（如 近14天低价 / 已省¥3）' }),
  price: z.string().meta({ label: '疯抢价' }),
  unit: z.string().optional().meta({ label: '计价单位' }),
  channelLabel: z.string().optional().meta({ label: '频道商品角标' }),
  originPrice: z.string().meta({ label: '划线原价' }),
})

export const frenzyHeroHeaderProps = z.object({
  region: z.enum(['all', 'navigation', 'floors']).default('all').meta({ label: '渲染区域', description: 'all整体展示；navigation固定标题和翻牌；floors滚动楼层' }),

  title: z.string().default('今日疯抢').meta({ label: '会场标题' }),
  subscribed: z.boolean().default(false).meta({ label: '是否已订阅' }),
  cartCount: z.number().int().min(0).default(0).meta({ label: '购物车数量，由页面传入' }),
  noticeText: z.string().default('没有次数了，去做任务赚次数吧').meta({ label: '任务提示条文案' }),
  noticeActionText: z.string().default('查看活动').meta({ label: '任务按钮文案' }),
  bannerLead: z.string().default('限时抢特价').meta({ label: '秒杀楼层标题' }),
  remainingMilliseconds: z.number().min(0).default(17126400).meta({ label: '秒杀剩余毫秒数，由页面统一传入' }),
  flashMoreProducts: frenzyDealListDef.props.shape.deals.optional().meta({ label: '限时抢弹窗商品列表' }),
  mindMoreProducts: frenzyDealListDef.props.shape.deals.optional().meta({ label: '省心价弹窗商品列表' }),
  mindProducts: frenzyMindPriceDef.props.shape.products.optional().meta({ label: '默认会场省心价横滑商品' }),
  flashItems: z.array(flashItemSchema).meta({ label: '顶部秒杀横滑商品' }),
})

export const frenzyHeroHeaderDef = blockDef({
  name: 'FrenzyHeroHeader',
  label: '今日疯抢会场页头',
  version: '1.0.0',
  status: 'draft',
  summary: '复用已确认的疯抢标题栏、翻牌入口、更多菜单订阅与已确认秒杀楼层与泳道商卡',
  source: 'packages/blocks/src/frenzy-hero-header',
  figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4110:24319' },
  props: frenzyHeroHeaderProps,
  slots: ['header', 'content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'subscribeToggle', label: '点击订阅/已订阅' },
    { name: 'sharePress', label: '点击分享' },
    { name: 'cartPress', label: '点击购物车' },
    { name: 'noticeAction', label: '点击查看活动' },
    { name: 'panelProductPress', label: '查看弹窗商品', payload: z.object({ id: z.string().meta({ label: '商品ID' }) }) },
    { name: 'panelBuyPress', label: '加购弹窗商品', payload: z.object({ id: z.string().meta({ label: '商品ID' }) }) },
    { name: 'flashMorePress', label: '查看全部限时抢' },
    { name: 'mindMorePress', label: '查看全部省心价' },
    { name: 'mindProductPress', label: '查看省心价商品', payload: z.object({ index: z.number().int().min(0).meta({ label: '商品序号' }) }) },
    { name: 'mindBuyPress', label: '加购省心价商品', payload: z.object({ index: z.number().int().min(0).meta({ label: '商品序号' }) }) },
    { name: 'flashItemBuy', label: '加购秒杀商品', payload: z.object({ id: z.string().meta({ label: '商品ID' }) }) },
    { name: 'flashItemPress', label: '查看秒杀商品', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        title: '今日疯抢',
        subscribed: false,
        flashItems: [
          { id: 'fl-1', image: placeholderImage('蓝莓', 160, 160), title: '秘鲁超大蓝莓 125g', hint: '近14天低价', price: '15.8', originPrice: '18.8' },
          { id: 'fl-2', image: placeholderImage('酸奶', 160, 160), title: '简爱0蔗糖发酵乳 4杯', hint: '已省¥3', price: '15.8', originPrice: '18.8' },
          { id: 'fl-3', image: placeholderImage('气泡水', 160, 160), title: '元气森林气泡水 480ml', hint: '已省¥3', price: '15.8', originPrice: '18.8' },
        ],
      },
    },
    {
      // 空态：没有疯抢商品（`flashItems` 允许为空数组）
      name: 'empty',
      label: '无疯抢商品（空态）',
      props: { title: '今日疯抢', subscribed: false, flashItems: [] },
    },
    {
      // 多状态：已订阅（真实页面 `frenzy-landing` 的 `subscribed` 变量取 true）
      name: 'subscribed',
      label: '已订阅',
      props: {
        title: '今日疯抢',
        subscribed: true,
        flashItems: [
          { id: 'fl-1', image: placeholderImage('蓝莓', 200, 200), title: '春果秘鲁超大蓝莓 125g', hint: '近14天低价', price: '15.8', originPrice: '18.8' },
        ],
      },
    },
    {
      // 边界：只有一个疯抢商品（真实数据 `frenzy-landing.flashItems` 的第一项）
      name: 'single-flash',
      label: '单个疯抢商品',
      props: {
        title: '今日疯抢',
        subscribed: false,
        flashItems: [
          { id: 'fl-1', image: placeholderImage('蓝莓', 200, 200), title: '春果秘鲁超大蓝莓 125g', hint: '近14天低价', price: '15.8', originPrice: '18.8' },
        ],
      },
    },
  ],
})
