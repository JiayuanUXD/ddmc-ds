import {paymentOrderGiftContract} from './payment-order-gift/payment-order-gift.contract.js'
export {paymentOrderGiftContract} from './payment-order-gift/payment-order-gift.contract.js'
import {paymentActionGroupContract} from './payment-action-group/payment-action-group.contract.js'
export {paymentActionGroupContract} from './payment-action-group/payment-action-group.contract.js'
import {paymentSceneBackgroundContract} from './payment-scene-background/payment-scene-background.contract.js'
export {paymentSceneBackgroundContract} from './payment-scene-background/payment-scene-background.contract.js'
import {paymentResultHeaderContract} from './payment-result-header/payment-result-header.contract.js'
export {paymentResultHeaderContract} from './payment-result-header/payment-result-header.contract.js'
import {paymentBenefitBarContract} from './payment-benefit-bar/payment-benefit-bar.contract.js'
export {paymentBenefitBarContract} from './payment-benefit-bar/payment-benefit-bar.contract.js'
import {paymentFlipRewardContract} from './payment-flip-reward/payment-flip-reward.contract.js'
export {paymentFlipRewardContract} from './payment-flip-reward/payment-flip-reward.contract.js'
import {paymentCampaignCardContract} from './payment-campaign-card/payment-campaign-card.contract.js'
export {paymentCampaignCardContract} from './payment-campaign-card/payment-campaign-card.contract.js'
import {paymentCommunityBannerContract} from './payment-community-banner/payment-community-banner.contract.js'
export {paymentCommunityBannerContract} from './payment-community-banner/payment-community-banner.contract.js'
import {cartFloatingActionsContract} from './cart-floating-actions/cart-floating-actions.contract.js'
import {cartGiftBarContract,cartGiftBarProps} from './cart-gift-bar/cart-gift-bar.contract.js'
import {cartRecommendationsContract} from './cart-recommendations/cart-recommendations.contract.js'
import {cartGiftCardContract,cartGiftCardProps} from './cart-gift-card/cart-gift-card.contract.js'
import {cartProductCardContract,cartProductCardProps} from './cart-product-card/cart-product-card.contract.js'
import {cartBenefitCardContract} from './cart-benefit-card/cart-benefit-card.contract.js'
import {cartNavigationContract} from './cart-navigation/cart-navigation.contract.js'
import {searchFieldContract} from './search-field/search-field.contract.js'
export {searchFieldContract} from './search-field/search-field.contract.js'
import {searchProductCardContract} from './search-product-card/search-product-card.contract.js'
export {searchProductCardContract} from './search-product-card/search-product-card.contract.js'
import { searchRankingCardContract } from './search-ranking-card/search-ranking-card.contract.js'
export { searchRankingCardContract } from './search-ranking-card/search-ranking-card.contract.js'
import { searchPromotionCardContract } from './search-promotion-card/search-promotion-card.contract.js'
export { searchPromotionCardContract } from './search-promotion-card/search-promotion-card.contract.js'
import { searchQuickFilterContract } from './search-quick-filter/search-quick-filter.contract.js'
export { searchQuickFilterContract } from './search-quick-filter/search-quick-filter.contract.js'
import { searchSuggestionItemContract } from './search-suggestion-item/search-suggestion-item.contract.js'
export { searchSuggestionItemContract } from './search-suggestion-item/search-suggestion-item.contract.js'
// node 安全入口（`@ddmc-ds/biz/contracts`）：只导出组件契约，供纯 node/tsx 脚本消费（清单生成脚本
// `pnpm manifest`、页面校验器 `pnpm check:pages` 等，阶段方案 §6）。这些脚本跑在 tsx/node 里，
// 没有 Vite 的转换管线，帮不上 CSS/antd-mobile 的忙。
//
// 不要在这里 `export *` 各组件目录下的 `index.ts`——那些会连带导出组件实现（`Price`、`CouponCard`
// 等），组件实现 `import '@ddmc-ds/ui'`（主入口），主入口又 `import 'antd-mobile'`；antd-mobile 的
// CJS 版本内部逐组件 `require` 自己的 `.css`，纯 node 环境下会直接抛 `SyntaxError`（CSS 不是合法
// JS）。这里改成直接从每个组件的 `<name>.contract.ts` 导入，绕开各组件目录的 `index.ts`，从源头
// 避免碰到 antd-mobile。原理与 `packages/ui/src/contracts.ts` 完全一致。
//
// `packages/biz/src/index.ts`（主入口，给浏览器/Vite 环境用）的 `contracts` 直接从这里
// `export { contracts } from './contracts.js'` 重新导出，不再手写第二份数组。
import type { ZodRawShape } from 'zod'
import { priceTextTagContract } from './price-text-tag/price-text-tag.contract.js'
import { locationBarContract } from './location-bar/location-bar.contract.js'
import type { Contract } from '@ddmc-ds/ui/contracts'
import { addToCartBarContract } from './add-to-cart-bar/add-to-cart-bar.contract.js'
import { couponCardContract } from './coupon-card/coupon-card.contract.js'
import { dividerTitleContract } from './divider-title/divider-title.contract.js'
import { ingredientBadgeContract } from './ingredient-badge/ingredient-badge.contract.js'
import { memberBadgeContract } from './member-badge/member-badge.contract.js'
import { mindBeltContract } from './mind-belt/mind-belt.contract.js'
import { moduleTitleContract } from './module-title/module-title.contract.js'
import { priceContract } from './price/price.contract.js'
import { frenzyPriceTagContract } from './frenzy-price-tag/frenzy-price-tag.contract.js'
import { marketingTagSchema, productCardContract } from './product-card/product-card.contract.js'
import { searchBarContract } from './search-bar/search-bar.contract.js'
import { iconGridContract } from './icon-grid/icon-grid.contract.js'
import { todayFrenzyContract } from './today-frenzy/today-frenzy.contract.js'
import { dingdongFeaturesContract } from './dingdong-features/dingdong-features.contract.js'
import { productInfoListContract } from './product-info-list/product-info-list.contract.js'

export {
 cartGiftCardContract,
 cartGiftCardProps,
 cartProductCardContract,
 cartProductCardProps,
 cartBenefitCardContract,
 cartNavigationContract,
  addToCartBarContract,
  couponCardContract,
  dingdongFeaturesContract,
  dividerTitleContract,
  iconGridContract,
  ingredientBadgeContract,
  memberBadgeContract,
  mindBeltContract,
  moduleTitleContract,
  marketingTagSchema,
  priceContract,
  priceTextTagContract,
  locationBarContract,
  frenzyPriceTagContract,
  productCardContract,
  productInfoListContract,
  searchBarContract,
  todayFrenzyContract,
}

/** 本包全部组件的契约，供 node 端工具消费（清单生成脚本、页面校验器等） */
export const contracts: Contract<ZodRawShape>[] = [
  paymentOrderGiftContract,
  paymentActionGroupContract,
  paymentSceneBackgroundContract,
  paymentResultHeaderContract,
  paymentBenefitBarContract,
  paymentFlipRewardContract,
  paymentCampaignCardContract,
  paymentCommunityBannerContract,

  cartFloatingActionsContract,
  cartGiftBarContract,
 cartRecommendationsContract,
 cartGiftCardContract,
 cartProductCardContract,
 cartBenefitCardContract,
 cartNavigationContract,
  searchFieldContract,
  searchProductCardContract,
  searchRankingCardContract,
  searchPromotionCardContract,
  searchQuickFilterContract,
  searchSuggestionItemContract,
  priceContract,
  priceTextTagContract,
  locationBarContract,
  frenzyPriceTagContract,
  mindBeltContract,
  couponCardContract,
  addToCartBarContract,
  ingredientBadgeContract,
  memberBadgeContract,
  dividerTitleContract,
  moduleTitleContract,
  productCardContract,
  searchBarContract,
  iconGridContract,
  todayFrenzyContract,
  dingdongFeaturesContract,
  productInfoListContract,
]

export {cartRecommendationsContract,cartGiftBarContract,cartGiftBarProps}

export {cartFloatingActionsContract}
