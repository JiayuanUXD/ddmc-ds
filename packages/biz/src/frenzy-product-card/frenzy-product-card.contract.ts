import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyProductCardMeta } from './frenzy-product-card.meta.js'

export const frenzyProductCardContract = defineContract({
  ...frenzyProductCardMeta,
  label: '新版疯抢商卡', layer: 'biz', status: 'draft',
  summary: '疯抢频道的秒杀小卡与列表卡：商品信息、专享价、原价与独立抢购入口',
  source: 'packages/biz/src/frenzy-product-card',
  figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '3373:32366' },
  props: z.object({
    layout: z.enum(['compact', 'list']).default('compact').meta({ label: '布局', description: 'compact=秒杀小卡；list=疯抢列表卡' }),
    image: z.string().meta({ label: '商品图片', description: '业务传入的商品主图地址' }),
    title: z.string().meta({ label: '商品名称', description: '最多两行，超出截断' }),
    price: z.string().meta({ label: '疯抢售价', description: '字符串金额，不在组件内计算优惠' }),
    originalPrice: z.string().optional().meta({ label: '划线原价' }),
    unit: z.string().optional().meta({ label: '计价单位', description: '如 /盒，列表布局展示' }),
    benefit: z.string().optional().meta({ label: '优惠说明', description: '如近14天低价；只展示业务提供的文案' }),
    channelLabel: z.string().optional().meta({ label: '频道标签', description: '如频道专享价，只在秒杀小卡展示' }),
    tags: z.array(z.string().meta({ label: '标签文案' })).default([]).meta({ label: '营销标签', description: '列表卡最多展示三个；复用现有 Tag' }),
  }),
  callbacks: [
    { name: 'onPress', label: '查看商品', payload: z.object({ title: z.string().meta({ label: '商品名称' }), price: z.string().meta({ label: '疯抢售价' }) }) },
    { name: 'onBuyPress', label: '点击抢购', payload: z.object({ title: z.string().meta({ label: '商品名称' }), price: z.string().meta({ label: '疯抢售价' }) }) },
  ],
  variants: [
    { name: 'compact', label: '秒杀小卡', props: { layout: 'compact', image: '', title: '叮咚定制混合莓', price: '15.8', originalPrice: '18.8', channelLabel: '频道专享价', benefit: '近14天低价' } },
    { name: 'list', label: '疯抢列表卡', props: { layout: 'list', image: '', title: '【日日鲜】黄天鹅溏心蛋鸡肉亲子丼三明治135g', price: '11.8', originalPrice: '13.8', unit: '/盒', tags: ['近21天低价', '买1赠1'] } },
  ],
  states: [{ name: 'default', label: '可售展示态' }],
})
