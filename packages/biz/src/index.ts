import {paymentOrderGiftDemos} from './payment-order-gift/index.js'
export * from './payment-order-gift/index.js'
import {paymentActionGroupDemos} from './payment-action-group/index.js'
export * from './payment-action-group/index.js'
import {paymentSceneBackgroundDemos} from './payment-scene-background/index.js'
export * from './payment-scene-background/index.js'
import {paymentResultHeaderDemos} from './payment-result-header/index.js'
export * from './payment-result-header/index.js'
import {paymentBenefitBarDemos} from './payment-benefit-bar/index.js'
export * from './payment-benefit-bar/index.js'
import {paymentFlipRewardDemos} from './payment-flip-reward/index.js'
export * from './payment-flip-reward/index.js'
import {paymentCampaignCardDemos} from './payment-campaign-card/index.js'
export * from './payment-campaign-card/index.js'
import {paymentCommunityBannerDemos} from './payment-community-banner/index.js'
export * from './payment-community-banner/index.js'
import {cartFloatingActionsDemos} from './cart-floating-actions/index.js'
export * from './cart-floating-actions/index.js'
import {cartGiftBarDemos} from './cart-gift-bar/index.js'
export * from './cart-gift-bar/index.js'
import {cartRecommendationsDemos} from './cart-recommendations/index.js'
export * from './cart-recommendations/index.js'
import {cartGiftCardDemos} from './cart-gift-card/index.js'
export * from './cart-gift-card/index.js'
import {cartProductCardDemos} from './cart-product-card/index.js'
export * from './cart-product-card/index.js'
import {cartBenefitCardDemos} from './cart-benefit-card/index.js'
export * from './cart-benefit-card/index.js'
import {cartNavigationDemos} from './cart-navigation/index.js'
export * from './cart-navigation/index.js'
import {searchFieldDemos} from './search-field/index.js'
export * from './search-field/index.js'
import {searchProductCardDemos} from './search-product-card/index.js'
export * from './search-product-card/index.js'
import { searchRankingCardDemos } from './search-ranking-card/index.js'
export * from './search-ranking-card/index.js'
import { searchPromotionCardDemos } from './search-promotion-card/index.js'
export * from './search-promotion-card/index.js'
import { searchQuickFilterDemos } from './search-quick-filter/index.js'
export * from './search-quick-filter/index.js'
import { searchSuggestionItemDemos } from './search-suggestion-item/index.js'
export * from './search-suggestion-item/index.js'
import type { Demo } from '@ddmc-ds/ui'
import { priceTextTagDemos } from './price-text-tag/index.js'
export * from './price-text-tag/index.js'
import { locationBarDemos } from './location-bar/index.js'
export * from './location-bar/index.js'
import { frenzyPriceTagDemos } from './frenzy-price-tag/index.js'
import { addToCartBarDemos } from './add-to-cart-bar/index.js'
import { couponCardDemos } from './coupon-card/index.js'
import { dividerTitleDemos } from './divider-title/index.js'
import { ingredientBadgeDemos } from './ingredient-badge/index.js'
import { memberBadgeDemos } from './member-badge/index.js'
import { mindBeltDemos } from './mind-belt/index.js'
import { moduleTitleDemos } from './module-title/index.js'
import { priceDemos } from './price/index.js'
import { productCardDemos } from './product-card/index.js'
import { demos as searchBarDemos } from './search-bar/index.js'
import { demos as iconGridDemos } from './icon-grid/index.js'
import { demos as todayFrenzyDemos } from './today-frenzy/index.js'
import { demos as dingdongFeaturesDemos } from './dingdong-features/index.js'
import { demos as productInfoListDemos } from './product-info-list/index.js'

export * from './price/index.js'
export * from './frenzy-price-tag/index.js'
export * from './mind-belt/index.js'
export * from './coupon-card/index.js'
export * from './add-to-cart-bar/index.js'
export * from './ingredient-badge/index.js'
export * from './member-badge/index.js'
export * from './divider-title/index.js'
export * from './module-title/index.js'
export * from './product-card/index.js'
export * from './search-bar/index.js'
export * from './icon-grid/index.js'
export * from './today-frenzy/index.js'
export * from './dingdong-features/index.js'
export * from './product-info-list/index.js'

/** 本包全部组件的契约（与 node 安全入口 `@ddmc-ds/biz/contracts` 是同一份，不重复维护） */
export { contracts } from './contracts.js'

/** 组件英文名 → 该组件的示例列表 */
export const demos: Record<string, Demo[]> = {
  PaymentOrderGift: paymentOrderGiftDemos,
  PaymentActionGroup: paymentActionGroupDemos,
  PaymentSceneBackground: paymentSceneBackgroundDemos,
  PaymentResultHeader: paymentResultHeaderDemos,
  PaymentBenefitBar: paymentBenefitBarDemos,
  PaymentFlipReward: paymentFlipRewardDemos,
  PaymentCampaignCard: paymentCampaignCardDemos,
  PaymentCommunityBanner: paymentCommunityBannerDemos,

 CartFloatingActions:cartFloatingActionsDemos,
  CartGiftBar:cartGiftBarDemos,
  CartRecommendations:cartRecommendationsDemos,
 CartGiftCard:cartGiftCardDemos,
 CartProductCard:cartProductCardDemos,
 CartBenefitCard:cartBenefitCardDemos,
  CartNavigation: cartNavigationDemos,
  SearchField:searchFieldDemos,
  SearchProductCard:searchProductCardDemos,
  SearchRankingCard: searchRankingCardDemos,
  SearchPromotionCard: searchPromotionCardDemos,
  SearchQuickFilter: searchQuickFilterDemos,
  SearchSuggestionItem: searchSuggestionItemDemos,
  Price: priceDemos,
  PriceTextTag: priceTextTagDemos,
  LocationBar: locationBarDemos,
  FrenzyPriceTag: frenzyPriceTagDemos,
  MindBelt: mindBeltDemos,
  CouponCard: couponCardDemos,
  AddToCartBar: addToCartBarDemos,
  IngredientBadge: ingredientBadgeDemos,
  MemberBadge: memberBadgeDemos,
  DividerTitle: dividerTitleDemos,
  ModuleTitle: moduleTitleDemos,
  ProductCard: productCardDemos,
  SearchBar: searchBarDemos,
  IconGrid: iconGridDemos,
  TodayFrenzy: todayFrenzyDemos,
  DingdongFeatures: dingdongFeaturesDemos,
  ProductInfoList: productInfoListDemos,
}
