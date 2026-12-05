import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 接手 T9 新建：「我的」页的权益栏（设计参考 Figma AJikPirZmrpaP59L6Gqhnn 12321:43156）是独立的白卡容器（自己的 margin 9 9 0、白底、圆角 12），
// 不在会员栏里，按计划 Task 9 Step 3 单独成楼层。三项等分：优惠券、福利·积分、余额·充值(元)。
export const benefitBarItemSchema = z.object({
  key: z.string().meta({ label: '权益项标识' }),
  value: z.string().meta({ label: '数值' }),
  label: z.string().meta({ label: '权益名称' }),
  badge: badgeDataSchema.optional().meta({ label: '角标', description: '数值右上角，Badge 数据形状，默认小红点；不传不显示' }),
})

export const profileBenefitBarProps = z.object({
  items: z.array(benefitBarItemSchema).meta({ label: '权益项列表' }),
})

export const profileBenefitBarDef = blockDef({
  name: 'ProfileBenefitBar',
  label: '权益栏',
  version: '1.0.0',
  status: 'draft',
  summary: '「我的」页权益栏：优惠券、福利·积分、余额·充值等数值入口，数字在上、名称在下，等分一行',
  source: 'packages/blocks/src/profile-benefit-bar',
  props: profileBenefitBarProps,
  slots: ['content'],
  events: [
    {
      name: 'itemPress',
      label: '点击权益项',
      payload: z.object({
        key: z.string().meta({ label: '权益项标识' }),
        label: z.string().meta({ label: '权益名称' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '优惠券、积分、余额（「我的」页）',
      props: {
        items: [
          { key: 'coupon', value: '0', label: '优惠券' },
          { key: 'points', value: '0', label: '福利·积分' },
          { key: 'balance', value: '0.00', label: '余额·充值(元)' },
        ],
      },
    },
    {
      // 空态：没有权益项（`items` 允许为空数组）
      name: 'empty',
      label: '空权益条（空态）',
      props: { items: [] },
    },
    {
      // 边界：只有一项（真实数据 `profile.benefitBar.items` 的第一项）
      name: 'single-item',
      label: '单项权益',
      props: { items: [{ key: 'coupon', value: '0', label: '优惠券' }] },
    },
    {
      // 多状态：两项（真实数据的前两项）
      name: 'two-items',
      label: '两项权益',
      props: {
        items: [
          { key: 'coupon', value: '0', label: '优惠券' },
          { key: 'points', value: '0', label: '福利·积分' },
        ],
      },
    },
  ],
})

export default profileBenefitBarDef
