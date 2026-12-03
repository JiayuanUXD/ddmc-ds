import { z } from 'zod'
import { blockDef } from '../define.js'

export const promoGatherFooterProps = z.object({
  count: z.number().int().nonnegative().default(4).meta({ label: '已加购凑单件数' }),
  totalText: z.string().default('¥39').meta({ label: '凑单合计金额' }),
  buttonText: z.string().default('去购物车').meta({ label: '右侧主按钮文案' }),
})

export const promoGatherFooterDef = blockDef({
  name: 'PromoGatherFooter',
  label: '凑单会场底部结算栏',
  version: '1.0.0',
  status: 'draft',
  summary: '满减凑单会场底部吸底栏，展示凑单件数、合计金额与「去购物车」按钮',
  source: 'packages/blocks/src/promo-gather-footer',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25723:193261' },
  props: promoGatherFooterProps,
  slots: ['footer'],
  events: [{ name: 'goCart', label: '点击去购物车' }],
  variants: [{ name: 'default', label: '默认', props: { count: 4, totalText: '¥39', buttonText: '去购物车' } }],
})
