import { z } from 'zod'
import { frenzyProductCardContract } from '@ddmc-ds/biz/contracts'
import { blockDef } from '../define.js'
const product = frenzyProductCardContract.props.pick({ image: true, title: true, price: true, originalPrice: true, unit: true, benefit: true, tags: true, channelLabel: true, compactPriceStyle: true })
export const frenzyFlashSaleDef = blockDef({
 name: 'FrenzyFlashSale', label: '疯抢限时秒杀楼层', version: '0.1.0', status: 'draft',
 summary: '组合标题、商品卡和独立查看/购买入口的横滑楼层', source: 'packages/blocks/src/frenzy-flash-sale',
 figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4110:30628' },
 props: z.object({
  title: z.string().default('限时抢特价').meta({ label: '模块标题' }),
  remainingMilliseconds: z.number().min(0).default(17126400).meta({ label: '受控倒计时毫秒数' }),
  banner: z.string().optional().meta({ label: '营销横幅图片地址' }),
  products: z.array(product.meta({ label: '商品' })).min(1).meta({ label: '横滑商品列表' }),
 }),
 slots: [],
 events: [{ name: 'productPress', label: '查看商品', payload: z.object({ index: z.number().int().min(0).meta({ label: '商品序号' }) }) }, { name: 'buyPress', label: '抢购或加购', payload: z.object({ index: z.number().int().min(0).meta({ label: '商品序号' }) }) }],
 variants: [{ name: 'default', label: '默认楼层', props: { products: [{ image: '', title: '叮咚定制混合莓', price: '15.8', originalPrice: '18.8', tags: ['低至6.5折', '仅剩10件'] }] } }],
})
