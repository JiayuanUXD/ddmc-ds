import { z } from 'zod'
import { cartRecommendationsContract } from '@ddmc-ds/biz/contracts'
import { blockDef } from '../define.js'
import { paymentActionGroupContract } from './parts/payment-action-group/payment-action-group.schema.js'
import { paymentBenefitBarContract } from './parts/payment-benefit-bar/payment-benefit-bar.schema.js'
import { paymentCampaignCardContract } from './parts/payment-campaign-card/payment-campaign-card.schema.js'
import { paymentFlipRewardContract } from './parts/payment-flip-reward/payment-flip-reward.schema.js'
import { paymentOrderGiftContract } from './parts/payment-order-gift/payment-order-gift.schema.js'
import { paymentResultHeaderContract } from './parts/payment-result-header/payment-result-header.schema.js'

export const paymentResultContentProps = z.object({
  appearance: z.enum(['guest', 'member']).default('guest').meta({ label: '用户身份' }),
  header: paymentResultHeaderContract.props.optional().meta({ label: '支付成功头部' }),
  actions: paymentActionGroupContract.props.optional().meta({ label: '支付按钮组合' }),
  benefits: paymentBenefitBarContract.props.optional().meta({ label: '会员本单权益' }),
  reward: paymentFlipRewardContract.props.optional().meta({ label: '翻牌机会与已领取奖励' }),
  orderGift: paymentOrderGiftContract.props.optional().meta({ label: '新人连续下单奖励，传入时替代翻牌' }),
  campaign: paymentCampaignCardContract.props.optional().meta({ label: '购后专题，未传时使用已核对的花卉专题原图及商品' }),
  communityImage: z.string().optional().meta({ label: '入群资源图，未传时复用已核对切图，空字符串保留空资源位' }),
  recommendations: cartRecommendationsContract.props.shape.items.optional().meta({ label: '猜你喜欢，复用通用推荐组件' }),
})

export const paymentResultContentDef = blockDef({
  name: 'PaymentResultContent',
  label: '支付结果内容',
  version: '1.0.0',
  status: 'draft',
  summary: '复用支付业务组件组成完整内容：场景、成功头部、按钮、会员权益、翻牌或下单有礼、专题、入群及推荐',
  source: 'packages/blocks/src/payment-result-content',
  props: paymentResultContentProps,
  slots: ['content'],
  events: [
    { name: 'backPress', label: '返回购物车' },
    { name: 'orderPress', label: '查看订单' },
    { name: 'pickupGuidePress', label: '查看自提攻略' },
    { name: 'pointsPress', label: '领取积分' },
    { name: 'appendPress', label: '追加商品' },
    { name: 'flipSelect', label: '翻开卡牌', payload: z.object({ key: z.string().meta({ label: '卡牌标识' }) }) },
    { name: 'rewardPress', label: '使用翻牌奖励', payload: z.object({ key: z.string().meta({ label: '卡牌标识' }) }) },
    { name: 'rulesPress', label: '查看奖励规则' },
    { name: 'campaignPress', label: '查看购后专题' },
    { name: 'productPress', label: '查看专题商品', payload: z.object({ key: z.string().meta({ label: '商品标识' }) }) },
    { name: 'cartPress', label: '加购专题商品', payload: z.object({ key: z.string().meta({ label: '商品标识' }) }) },
    { name: 'communityPress', label: '进入福利群' },
    { name: 'recommendationPress', label: '查看推荐商品', payload: z.object({ index: z.number().meta({ label: '商品序号' }) }) },
    { name: 'recommendationCartPress', label: '加购推荐商品', payload: z.object({ index: z.number().meta({ label: '商品序号' }) }) },
  ] as const,
  variants: [
    { name: 'guest', label: '普通用户', props: { appearance: 'guest' } },
    { name: 'member', label: '会员用户', props: { appearance: 'member', benefits: { savings: '5.31', cashback: '1.3' } } },
  ],
})
