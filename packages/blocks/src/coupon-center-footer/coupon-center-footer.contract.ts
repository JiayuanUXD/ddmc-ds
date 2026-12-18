import { z } from 'zod'
import { blockDef } from '../define.js'

export const couponCenterFooterProps = z.object({
  scene: z.enum(['standard', 'checkout']).optional().meta({ label: '底部操作场景' }),
  sticky: z.boolean().optional().meta({ label: '抽屉底部固定' }),
  brand: z.boolean().optional().meta({ label: '品牌绿色确认按钮' }),
  summary: z.string().optional().meta({ label: '选券摘要' }),
  buttonText: z.string().default('福利中心').meta({ label: '按钮文案' }),
})

export const couponCenterFooterDef = blockDef({
  name: 'CouponCenterFooter',
  label: '优惠券底部福利栏',
  version: '1.0.0',
  status: 'draft',
  summary: '我的优惠券页底部吸底通栏按钮，引导进入福利中心领券',
  source: 'packages/blocks/src/coupon-center-footer',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25721:192567' },
  props: couponCenterFooterProps,
  slots: ['footer', 'content'],
  events: [{ name: 'actionPress', label: '点击底部福利中心按钮' }],
  variants: [{ name: 'default', label: '默认', props: { buttonText: '福利中心' } }],
})
