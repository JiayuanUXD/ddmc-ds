import { z } from 'zod'
import { blockDef } from '../define.js'

/** 提单页支付栏（接手 T12 按 Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「支付栏」25720:189033 重做）。
 * 只做白底那一条（Frame 71 25720:189034，390×54）；下面的 Home Indicator（25720:189041）由二级页骨架负责。
 * 帧里没有「明细」入口、没有禁用态：原来的 detailPress、disabled 与「实付:」写法删除。 */
export const checkoutPayBarProps = z.object({
  label: z.string().default('待支付').meta({ label: '金额前的文字（14/16/400）' }),
  currency: z.string().default('¥').meta({ label: '币种符号（12/14/700，价格红）' }),
  amount: z.string().meta({ label: '待支付金额数字（20/20/700，价格红），如「88」' }),
  discountText: z.string().optional().meta({ label: '金额下方的红字（11/14/400），整段文字，如「已优惠￥10.01」；不传不显示' }),
  payButtonText: z.string().default('立即支付').meta({ label: '支付按钮文字' }),
})

export const checkoutPayBarDef = blockDef({
  name: 'CheckoutPayBar',
  label: '提单支付栏',
  version: '2.0.0',
  status: 'draft',
  summary: '提单页底部支付栏：待支付金额、已优惠、红色渐变「立即支付」按钮；按 Figma 支付栏 25720:189034',
  source: 'packages/blocks/src/checkout-pay-bar',
  props: checkoutPayBarProps,
  slots: ['footer'],
  events: [
    {
      name: 'payPress',
      label: '点「立即支付」',
      payload: z.object({ amount: z.string().meta({ label: '待支付金额数字（即 amount）' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '提单页帧（25720:189034）',
      props: { amount: '88', discountText: '已优惠￥10.01' },
    },
  ],
})

export default checkoutPayBarDef
