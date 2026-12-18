import { vars } from '@ddmc-ds/tokens'
import { StatusBar } from '@ddmc-ds/ui'
import { CartRecommendations } from '@ddmc-ds/biz'
import { PaymentActionGroup } from './parts/payment-action-group/PaymentActionGroup.js'
import { PaymentBenefitBar } from './parts/payment-benefit-bar/PaymentBenefitBar.js'
import { PaymentCampaignCard } from './parts/payment-campaign-card/PaymentCampaignCard.js'
import { PaymentCommunityBanner } from './parts/payment-community-banner/PaymentCommunityBanner.js'
import { PaymentFlipReward } from './parts/payment-flip-reward/PaymentFlipReward.js'
import { PaymentOrderGift } from './parts/payment-order-gift/PaymentOrderGift.js'
import { PaymentResultHeader } from './parts/payment-result-header/PaymentResultHeader.js'
import { paymentResultArtwork } from './parts/payment-result-header/artwork.js'
import { PaymentSceneBackground } from './parts/payment-scene-background/PaymentSceneBackground.js'
import { defineBlock } from '../define.js'
import { paymentResultContentDef } from './payment-result-content.contract.js'

const campaign = {
  artwork: paymentResultArtwork.campaign,
  products: [
    { key: 'carnation', title: '粉色康乃馨花束 感恩好礼好礼好礼', image: paymentResultArtwork.carnation, price: '38.76', originalPrice: '40.76', tag: '特惠' },
    { key: 'sunflower', title: '向日葵混合花束', image: paymentResultArtwork.sunflower, price: '38.76', tag: '特惠' },
  ],
}

export const paymentResultContentBlock = defineBlock({
  ...paymentResultContentDef,
  render: (props, ctx) => {
    const member = props.appearance === 'member'
    const layout = props.actions?.layout ?? 'points-append'
    return (
      // 原稿屏蔽暗黑模式；同既有支付组件预览，内容始终引用浅色设计变量。
      <div data-theme="light" data-ddmc-theme-support="light-only" data-part="payment-result-content" className="relative isolate bg-page" style={{ width: vars.layout.screen.width }}>
        <div className="absolute inset-x-0 top-0 pointer-events-none" aria-hidden="true">
          <PaymentSceneBackground variant={props.appearance} />
        </div>
        <div className="relative">
          <StatusBar theme={member ? 'light' : 'dark'} />
          <PaymentResultHeader
            {...props.header}
            variant={props.header?.variant === 'pickup' ? 'pickup' : member ? 'member' : 'guest'}
            appearance={props.appearance}
            showOrder={props.header?.showOrder ?? !layout.startsWith('order')}
            onBackPress={ctx.handler('backPress')}
            onOrderPress={ctx.handler('orderPress')}
            onPickupGuidePress={ctx.handler('pickupGuidePress')}
          />
          <PaymentActionGroup {...props.actions} appearance={props.appearance}
            onPointsPress={ctx.handler('pointsPress')} onOrderPress={ctx.handler('orderPress')} onAppendPress={ctx.handler('appendPress')} />
          <div className="flex flex-col gap-9 px-9 pt-9 pb-24">
            {member && <PaymentBenefitBar savings={props.benefits?.savings} cashback={props.benefits?.cashback} appearance="member" />}
            {props.orderGift ? <PaymentOrderGift {...props.orderGift} onRulesPress={ctx.handler('rulesPress')} /> :
              <PaymentFlipReward {...props.reward} onSelect={ctx.handler('flipSelect')} onRewardPress={ctx.handler('rewardPress')} onRulesPress={ctx.handler('rulesPress')} />}
            <PaymentCampaignCard {...(props.campaign ?? campaign)} onPress={ctx.handler('campaignPress')}
              onProductPress={ctx.handler('productPress')} onCartPress={ctx.handler('cartPress')} />
            <PaymentCommunityBanner image={props.communityImage ?? paymentResultArtwork.community} onPress={ctx.handler('communityPress')} />
            {props.recommendations && props.recommendations.length > 0 && <CartRecommendations items={props.recommendations}
              onItemPress={ctx.handler('recommendationPress')} onCartPress={ctx.handler('recommendationCartPress')} />}
          </div>
        </div>
      </div>
    )
  },
})
