import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const benefitCouponSchema = z.object({
  id: z.string().meta({ label: '权益券 ID' }),
  amountInt: z.string().meta({ label: '金额整数部分' }),
  amountDec: z.string().optional().meta({ label: '金额小数部分' }),
  countdown: z.string().meta({ label: '倒计时文案' }),
  title: z.string().meta({ label: '券标题' }),
  actionText: z.string().default('去使用').meta({ label: '操作文案' }),
})

const rewardActivitySchema = z.object({
  id: z.string().meta({ label: '活动 ID' }),
  image: z.string().meta({ label: '活动插图' }),
  title: z.string().meta({ label: '活动标题' }),
  subtitle: z.string().meta({ label: '活动副标题' }),
  actionText: z.string().default('去领取').meta({ label: '操作按钮文案' }),
})

export const paySuccessBenefitsProps = z.object({
  benefitTitle: z.string().default('本单权益已领取').meta({ label: '权益区标题' }),
  ruleText: z.string().default('规则').meta({ label: '规则入口文案' }),
  coupons: z.array(benefitCouponSchema).meta({ label: '已领取权益券列表' }),
  activityTitle: z.string().default('参与活动领奖励').meta({ label: '活动区标题' }),
  activity: rewardActivitySchema.optional().meta({ label: '活动横幅' }),
  recommendTitle: z.string().optional().meta({ label: '底部推荐分隔标题' }),
})

export const paySuccessBenefitsDef = blockDef({
  name: 'PaySuccessBenefits',
  label: '支付成功权益与活动',
  version: '1.0.0',
  status: 'draft',
  summary: '支付成功页中部模块，包含本单已领取权益券、参与活动领奖励卡片与底部猜你喜欢分隔标题',
  source: 'packages/blocks/src/pay-success-benefits',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25720:191897' },
  props: paySuccessBenefitsProps,
  slots: ['content'],
  events: [
    { name: 'rulePress', label: '点击规则' },
    { name: 'couponPress', label: '点击权益券', payload: z.object({ id: z.string() }) },
    { name: 'activityPress', label: '点击参与活动', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        coupons: [
          { id: 'c1', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券' },
          { id: 'c2', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券' },
        ],
        activity: {
          id: 'fish',
          image: placeholderImage('活鱼', 120, 120),
          title: '0元领新鲜活鱼',
          subtitle: '快来鱼塘养鱼吧',
        },
        recommendTitle: '猜你喜欢',
      },
    },
  ],
})
