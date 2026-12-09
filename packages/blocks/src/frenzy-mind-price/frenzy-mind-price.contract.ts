import { z } from 'zod'
import { frenzyProductCardContract } from '@ddmc-ds/biz/contracts'
import { blockDef } from '../define.js'
const product = frenzyProductCardContract.props.pick({ image: true, title: true, price: true, originalPrice: true, unit: true, benefit: true, tags: true, channelLabel: true, compactPriceStyle: true }).extend({ compactPriceStyle: z.enum(['standard', 'member']).default('standard').meta({ label: '省心价商品价格样式' }) })
export const frenzyMindPriceDef = blockDef({
 name: 'FrenzyMindPrice', label: '疯抢省心价楼层', version: '0.1.0', status: 'draft',
 summary: '组合标题、商品卡和独立查看/购买入口的横滑楼层', source: 'packages/blocks/src/frenzy-mind-price',
 figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4110:31139' },
 props: z.object({
  title: z.string().default('省心价').meta({ label: '模块标题' }),
  badge: z.string().default('省心价 闭眼买').meta({ label: '标题营销标签' }),
  products: z.array(product.meta({ label: '商品' })).min(1).meta({ label: '横滑商品列表' }),
 }),
 slots: ['content'],
 events: [{ name: 'morePress', label: '查看全部' }, { name: 'productPress', label: '查看商品', payload: z.object({ index: z.number().int().min(0).meta({ label: '商品序号' }) }) }, { name: 'buyPress', label: '抢购或加购', payload: z.object({ index: z.number().int().min(0).meta({ label: '商品序号' }) }) }],
 variants: [{ name: 'default', label: '默认楼层', props: { products: [{ image: '', title: '叮咚定制混合莓', price: '15.8', originalPrice: '18.8', tags: ['低至6.5折', '仅剩10件'] }] } }],
})
