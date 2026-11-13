import { z } from 'zod'
import { badgeDataSchema, defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyProductCardMeta } from './frenzy-product-card.meta.js'

export const frenzyProductCardContract = defineContract({
  ...frenzyProductCardMeta,
  label: '新版疯抢商卡', layer: 'biz', status: 'draft',
  summary: '疯抢频道的秒杀小卡与列表卡：商品信息、专享价、原价与独立抢购入口',
  source: 'packages/biz/src/frenzy-product-card',
  figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4110:30594' },
  props: z.object({
    listStyle: z.enum(['card', 'flush']).default('flush').meta({ label: '列表商卡样式', description: 'card=四周留白的卡片商卡；flush=贴边的通栏商卡，仅 list 布局生效' }),
    priceType: z.enum(['regular', 'mind', 'channel']).default('regular').meta({ label: '列表价格类型' }),
    compactPriceStyle: z.enum(['frenzy', 'standard', 'member']).default('frenzy').meta({ label: '小卡价格样式' }),
    subtitle: z.string().optional().meta({ label: '商品副标题' }),
    orderCompleted: z.boolean().default(false).meta({ label: '已完成订单', description: '专享资格已使用，价格区置灰；仅加入购物车不会置灰' }),
    outOfStock: z.boolean().default(false).meta({ label: '全部库存售罄' }),
    campaignStock: z.enum(['available', 'sold-out']).default('available').meta({ label: '活动库存状态' }),
    badge: badgeDataSchema.optional().meta({ label: '已加购数量角标' }),
    progress: z.object({ value: z.number().min(0).max(1).meta({ label: '已抢比例' }), text: z.string().meta({ label: '库存进度文案' }) }).optional().meta({ label: '频道抢购进度' }),
    limitLabel: z.string().optional().meta({ label: '限购标签' }),
    layout: z.enum(['compact', 'list']).default('compact').meta({ label: '布局', description: 'compact=秒杀小卡；list=疯抢列表卡' }),
    image: z.string().meta({ label: '商品图片', description: '业务传入的商品主图地址' }),
    title: z.string().meta({ label: '商品名称', description: '最多两行，超出截断' }),
    price: z.string().meta({ label: '疯抢售价', description: '字符串金额，不在组件内计算优惠' }),
    originalPrice: z.string().optional().meta({ label: '划线原价' }),
    unit: z.string().optional().meta({ label: '计价单位', description: '如 /盒，列表布局展示' }),
    benefit: z.string().optional().meta({ label: '优惠说明', description: '如近14天低价；只展示业务提供的文案' }),
    channelLabel: z.string().optional().meta({ label: '频道标签', description: '如频道专享价，只在秒杀小卡展示' }),
    tags: z.array(z.string().meta({ label: '标签文案' })).default([]).meta({ label: '营销标签', description: '近 X 天低价带低价图标；列表复用 Tag，单行裁切不换行' }),
  }),
  callbacks: [
    { name: 'onRemindPress', label: '到货提醒', payload: z.object({ title: z.string().meta({ label: '商品名称' }), price: z.string().meta({ label: '售价' }) }) },
    { name: 'onSimilarPress', label: '找相似', payload: z.object({ title: z.string().meta({ label: '商品名称' }), price: z.string().meta({ label: '售价' }) }) },
    { name: 'onPress', label: '查看商品', payload: z.object({ title: z.string().meta({ label: '商品名称' }), price: z.string().meta({ label: '疯抢售价' }) }) },
    { name: 'onBuyPress', label: '点击抢购', payload: z.object({ title: z.string().meta({ label: '商品名称' }), price: z.string().meta({ label: '疯抢售价' }) }) },
  ],
  variants: [
    { name: 'mind', label: '省心价列表卡', props: { layout: 'list', priceType: 'mind', image: '', title: '智利西梅 约250g', price: '11.8', benefit: '低至6.3折' } },
    { name: 'channel', label: '频道专享价列表卡', props: { layout: 'list', priceType: 'channel', image: '', title: '智利西梅 约250g', price: '11.8', progress: { value: 0.4, text: '仅剩10件' } } },
    { name: 'compact', label: '秒杀小卡', props: { layout: 'compact', image: '', title: '叮咚定制混合莓', price: '15.8', originalPrice: '18.8', channelLabel: '频道专享价', benefit: '近14天低价' } },
    { name: 'card', label: '卡片商卡（四周留白）', props: { layout: 'list', listStyle: 'card', image: '', title: '智利西梅 约250g', price: '11.8', tags: ['近21天低价', '买1赠1'] } },
    { name: 'list', label: '通栏商卡（四周无间距）', props: { layout: 'list', image: '', title: '【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g', price: '11.8', originalPrice: '13.8', unit: '/盒', tags: ['近21天低价', '买1赠1'] } },
  ],
  states: [{ name: 'default', label: '可售展示态' }, { name: 'sold-out', label: '售罄未加购' }, { name: 'sold-out-added', label: '售罄已加购' }, { name: 'channel-added', label: '专享价已加购' }, { name: 'order-completed', label: '专享价已完单' }, { name: 'campaign-sold-out', label: '活动库存售罄' }, { name: 'channel-sold-out', label: '专享价全部售罄' }],
})
