import { z } from 'zod'
import { blockDef } from '../define.js'

export const checkoutPayBarProps = z.object({
  totalPrice: z.string().default('0.00').meta({ label: '实付总额' }),
  totalDiscount: z.string().optional().meta({ label: '已优惠文案，如“已省¥21.30”' }),
  payButtonText: z.string().default('立即支付').meta({ label: '支付按钮文案' }),
  disabled: z.boolean().optional().default(false).meta({ label: '是否禁用支付按钮' }),
})

export const checkoutPayBarDef = blockDef({
  name: 'CheckoutPayBar',
  label: '提单支付底栏',
  version: '1.0.0',
  status: 'draft',
  summary: '结算提单页底部常驻吸底支付栏，包含实付金额、优惠明细入口与支付按钮',
  source: 'packages/blocks/src/checkout-pay-bar',
  props: checkoutPayBarProps,
  slots: ['footer', 'content'],
  events: [
    {
      name: 'payPress',
      label: '点击立即支付',
      payload: z.object({
        amount: z.string().meta({ label: '支付总金额' }),
      }),
    },
    {
      name: 'detailPress',
      label: '点击优惠明细',
      payload: z.object({}),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '正常支付态',
      props: {
        totalPrice: '89.50',
        totalDiscount: '已省¥21.30',
        payButtonText: '立即支付',
        disabled: false,
      },
    },
    {
      name: 'disabled',
      label: '禁用态',
      props: {
        totalPrice: '0.00',
        payButtonText: '立即支付',
        disabled: true,
      },
    },
  ],
})

export default checkoutPayBarDef
