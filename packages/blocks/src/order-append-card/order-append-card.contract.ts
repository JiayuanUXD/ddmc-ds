import { z } from 'zod'
import { blockDef } from '../define.js'

export const orderAppendCardProps = z.object({
  title: z.string().default('追加商品可合并配送').meta({ label: '主标题' }),
  subtitle: z.string().default('订单还未分拣可免配送费追加商品').meta({ label: '说明文案' }),
  buttonText: z.string().default('追加商品').meta({ label: '按钮文案' }),
})

export const orderAppendCardDef = blockDef({
  name: 'OrderAppendCard',
  label: '订单待分拣追加商品卡',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情待分拣态的追加商品入口卡片，引导用户免配送费合并加购',
  source: 'packages/blocks/src/order-append-card',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:175918' },
  props: orderAppendCardProps,
  slots: ['content'],
  events: [{ name: 'appendPress', label: '点击追加商品' }],
  variants: [
    {
      name: 'default',
      label: '待分拣追加商品',
      props: {
        title: '追加商品可合并配送',
        subtitle: '订单还未分拣可免配送费追加商品',
        buttonText: '追加商品',
      },
    },
  ],
})

export default orderAppendCardDef
