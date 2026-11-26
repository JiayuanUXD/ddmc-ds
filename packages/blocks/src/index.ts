import { frenzyMindPriceBlock } from './frenzy-mind-price/index.js'
import { demos as frenzyMindPriceDemos } from './frenzy-mind-price/frenzy-mind-price.demos.js'
import { frenzyFlashSaleBlock } from './frenzy-flash-sale/index.js'
import { demos as frenzyFlashSaleDemos } from './frenzy-flash-sale/frenzy-flash-sale.demos.js'
import { cartFrequentPurchaseBlock } from './cart-frequent-purchase/index.js'
import { demos as cartFrequentPurchaseDemos } from './cart-frequent-purchase/cart-frequent-purchase.demos.js'
import {cartExchangeBlock} from './cart-exchange/index.js'
import {demos as cartExchangeDemos} from './cart-exchange/cart-exchange.demos.js'
import {searchHeaderBlock} from './search-header/index.js'
import {demos as searchHeaderDemos} from './search-header/search-header.demos.js'
import {searchContentBlock} from './search-content/index.js'
import {demos as searchContentDemos} from './search-content/search-content.demos.js'
import {searchTemplate} from './templates/search/index.js'
import {demos as searchTemplateDemos} from './templates/search/search.demos.js'
import type { Demo } from '@ddmc-ds/ui'
import { bottomActionBarBlock } from './bottom-action-bar/index.js'
import { demos as bottomActionBarDemos } from './bottom-action-bar/bottom-action-bar.demos.js'
import { couponListBlock } from './coupon-list/index.js'
import { demos as couponListDemos } from './coupon-list/coupon-list.demos.js'
import type { Block, Template } from './define.js'
import { priceEstimateBlock } from './price-estimate/index.js'
import { demos as priceEstimateDemos } from './price-estimate/price-estimate.demos.js'
import { productGalleryBlock } from './product-gallery/index.js'
import { demos as productGalleryDemos } from './product-gallery/product-gallery.demos.js'
import { productSummaryBlock } from './product-summary/index.js'
import { demos as productSummaryDemos } from './product-summary/product-summary.demos.js'
import { promoActivitiesBlock } from './promo-activities/index.js'
import { demos as promoActivitiesDemos } from './promo-activities/promo-activities.demos.js'
import { promoBarBlock } from './promo-bar/index.js'
import { demos as promoBarDemos } from './promo-bar/promo-bar.demos.js'
import { serviceBarBlock } from './service-bar/index.js'
import { demos as serviceBarDemos } from './service-bar/service-bar.demos.js'
import { primaryTemplate } from './templates/primary/index.js'
import { demos as primaryTemplateDemos } from './templates/primary/primary.demos.js'
import { secondaryTemplate } from './templates/secondary/index.js'
import { demos as secondaryTemplateDemos } from './templates/secondary/secondary.demos.js'
import { sheetTemplate } from './templates/sheet/index.js'
import { demos as sheetTemplateDemos } from './templates/sheet/sheet.demos.js'
import { reviewAreaBlock } from './review-area/index.js'
import { demos as reviewAreaDemos } from './review-area/review-area.demos.js'
import { faqBlock } from './faq/index.js'
import { demos as faqDemos } from './faq/faq.demos.js'
import { qualityTraceabilityBlock } from './quality-traceability/index.js'
import { demos as qualityTraceabilityDemos } from './quality-traceability/quality-traceability.demos.js'
import { soulRecipeBlock } from './soul-recipe/index.js'
import { demos as soulRecipeDemos } from './soul-recipe/soul-recipe.demos.js'
import { ingredientNutritionBlock } from './ingredient-nutrition/index.js'
import { demos as ingredientNutritionDemos } from './ingredient-nutrition/ingredient-nutrition.demos.js'
import { richTextDetailBlock } from './rich-text-detail/index.js'
import { demos as richTextDetailDemos } from './rich-text-detail/rich-text-detail.demos.js'
import { homeHeaderBlock } from './home-header/index.js'
import { demos as homeHeaderDemos } from './home-header/home-header.demos.js'
import { homeBannerBlock } from './home-banner/index.js'
import { demos as homeBannerDemos } from './home-banner/home-banner.demos.js'
import { homeIconGridBlock } from './home-icon-grid/index.js'
import { demos as homeIconGridDemos } from './home-icon-grid/home-icon-grid.demos.js'
import { homeTodayFrenzyBlock } from './home-today-frenzy/index.js'
import { demos as homeTodayFrenzyDemos } from './home-today-frenzy/home-today-frenzy.demos.js'
import { homeFeaturesBlock } from './home-features/index.js'
import { demos as homeFeaturesDemos } from './home-features/home-features.demos.js'
import { productWaterfallBlock } from './product-waterfall/index.js'
import { demos as productWaterfallDemos } from './product-waterfall/product-waterfall.demos.js'
import { categoryHeaderBlock } from './category-header/index.js'
import { demos as categoryHeaderDemos } from './category-header/category-header.demos.js'
import { categoryViewBlock } from './category-view/index.js'
import { demos as categoryViewDemos } from './category-view/category-view.demos.js'
import { cartHeaderBlock } from './cart-header/index.js'
import { demos as cartHeaderDemos } from './cart-header/cart-header.demos.js'
import { cartItemGroupBlock } from './cart-item-group/index.js'
import { demos as cartItemGroupDemos } from './cart-item-group/cart-item-group.demos.js'
import { cartSettleBarBlock } from './cart-settle-bar/index.js'
import { demos as cartSettleBarDemos } from './cart-settle-bar/cart-settle-bar.demos.js'
import { profileAdRowBlock } from './profile-ad-row/index.js'
import { demos as profileAdRowDemos } from './profile-ad-row/profile-ad-row.demos.js'
import { profileBenefitBarBlock } from './profile-benefit-bar/index.js'
import { demos as profileBenefitBarDemos } from './profile-benefit-bar/profile-benefit-bar.demos.js'
import { profileHeaderBlock } from './profile-header/index.js'
import { demos as profileHeaderDemos } from './profile-header/profile-header.demos.js'
import { profileOrderBeltBlock } from './profile-order-belt/index.js'
import { demos as profileOrderBeltDemos } from './profile-order-belt/profile-order-belt.demos.js'
import { profileServiceGridBlock } from './profile-service-grid/index.js'
import { demos as profileServiceGridDemos } from './profile-service-grid/profile-service-grid.demos.js'
import { checkoutAddressDeliveryBlock } from './checkout-address-delivery/index.js'
import { demos as checkoutAddressDeliveryDemos } from './checkout-address-delivery/checkout-address-delivery.demos.js'
import { checkoutPayBarBlock } from './checkout-pay-bar/index.js'
import { demos as checkoutPayBarDemos } from './checkout-pay-bar/checkout-pay-bar.demos.js'
import { pageNoticeBlock } from './page-notice/index.js'
import { demos as pageNoticeDemos } from './page-notice/page-notice.demos.js'
import { checkoutMemberCardBlock } from './checkout-member-card/index.js'
import { demos as checkoutMemberCardDemos } from './checkout-member-card/checkout-member-card.demos.js'
import { checkoutPriceDetailBlock } from './checkout-price-detail/index.js'
import { demos as checkoutPriceDetailDemos } from './checkout-price-detail/checkout-price-detail.demos.js'
import { orderStatusHeaderBlock } from './order-status-header/index.js'
import { demos as orderStatusHeaderDemos } from './order-status-header/order-status-header.demos.js'
import { orderRiderPanelBlock } from './order-rider-panel/index.js'
import { demos as orderRiderPanelDemos } from './order-rider-panel/order-rider-panel.demos.js'
import { orderInfoRowsBlock } from './order-info-rows/index.js'
import { demos as orderInfoRowsDemos } from './order-info-rows/order-info-rows.demos.js'
import { orderRewardEntryBlock } from './order-reward-entry/index.js'
import { demos as orderRewardEntryDemos } from './order-reward-entry/order-reward-entry.demos.js'
import { adSlotBlock } from './ad-slot/index.js'
import { demos as adSlotDemos } from './ad-slot/ad-slot.demos.js'
import { orderActionBarBlock } from './order-action-bar/index.js'
import { demos as orderActionBarDemos } from './order-action-bar/order-action-bar.demos.js'
import { orderItemBlock } from './order-item/index.js'
import { demos as orderItemDemos } from './order-item/order-item.demos.js'
import { orderItemCorridorBlock } from './order-item-corridor/index.js'
import { demos as orderItemCorridorDemos } from './order-item-corridor/order-item-corridor.demos.js'

export * from './contracts.js'

export {
  frenzyMindPriceBlock,
  frenzyFlashSaleBlock,
  cartFrequentPurchaseBlock,
  productGalleryBlock,
  productSummaryBlock,
  promoBarBlock,
  serviceBarBlock,
  bottomActionBarBlock,
  priceEstimateBlock,
  promoActivitiesBlock,
  couponListBlock,
  reviewAreaBlock,
  faqBlock,
  qualityTraceabilityBlock,
  soulRecipeBlock,
  ingredientNutritionBlock,
  richTextDetailBlock,
  homeHeaderBlock,
  homeBannerBlock,
  homeIconGridBlock,
  homeTodayFrenzyBlock,
  homeFeaturesBlock,
  productWaterfallBlock,
  categoryHeaderBlock,
  categoryViewBlock,
  cartHeaderBlock,
  cartItemGroupBlock,
  cartSettleBarBlock,
  profileHeaderBlock,
  profileBenefitBarBlock,
  profileOrderBeltBlock,
  profileAdRowBlock,
  profileServiceGridBlock,
  checkoutAddressDeliveryBlock,
  checkoutPayBarBlock,
  pageNoticeBlock,
  checkoutMemberCardBlock,
  checkoutPriceDetailBlock,
  orderStatusHeaderBlock,
  orderRiderPanelBlock,
  orderInfoRowsBlock,
  orderRewardEntryBlock,
  adSlotBlock,
  orderActionBarBlock,
  orderItemBlock,
  orderItemCorridorBlock,
  primaryTemplate,
  secondaryTemplate,
  sheetTemplate,
}

/**
 * 楼层类型（与契约名一致）→ 完整楼层实例（含 render）。显式标注成 `Record<string, Block<any>>`
 * （而不是让 TS 从字面量推出"每个键各自的具体 `Block<S>`"那种精确类型）：这正是页面引擎
 * `@ddmc-ds/page` 的 `Registry.blocks` 需要消费的形状（阶段方案 fix round 1 #3），`Block`/
 * `Template` 的 `render` 已改成方法简写语法（双变检查），这里的显式标注本身也是一处编译期断言——
 * 只要本文件能通过 typecheck，就证明"一堆具体楼层塞进 `Record<string, Block<any>>`"这件事总是
 * 类型安全的，不需要在消费端（`@ddmc-ds/page`）再做任何逐项转换。
 */
export const blocks: Record<string, Block<any>> = {
  SearchHeader: searchHeaderBlock,
  SearchContent: searchContentBlock,
  ProductGallery: productGalleryBlock,
  ProductSummary: productSummaryBlock,
  PromoBar: promoBarBlock,
  ServiceBar: serviceBarBlock,
  BottomActionBar: bottomActionBarBlock,
  PriceEstimate: priceEstimateBlock,
  PromoActivities: promoActivitiesBlock,
  CouponList: couponListBlock,
  ReviewArea: reviewAreaBlock,
  Faq: faqBlock,
  QualityTraceability: qualityTraceabilityBlock,
  SoulRecipe: soulRecipeBlock,
  IngredientNutrition: ingredientNutritionBlock,
  RichTextDetail: richTextDetailBlock,
  HomeHeader: homeHeaderBlock,
  HomeBanner: homeBannerBlock,
  HomeIconGrid: homeIconGridBlock,
  FrenzyFlashSale: frenzyFlashSaleBlock,
  FrenzyMindPrice: frenzyMindPriceBlock,
  HomeTodayFrenzy: homeTodayFrenzyBlock,
  HomeFeatures: homeFeaturesBlock,
  ProductWaterfall: productWaterfallBlock,
  CategoryHeader: categoryHeaderBlock,
  CategoryView: categoryViewBlock,
  CartHeader: cartHeaderBlock,
  CartItemGroup: cartItemGroupBlock,
  CartFrequentPurchase: cartFrequentPurchaseBlock,
  CartExchange: cartExchangeBlock,
  CartSettleBar: cartSettleBarBlock,
  ProfileHeader: profileHeaderBlock,
  ProfileBenefitBar: profileBenefitBarBlock,
  ProfileOrderBelt: profileOrderBeltBlock,
  ProfileAdRow: profileAdRowBlock,
  ProfileServiceGrid: profileServiceGridBlock,
  CheckoutAddressDelivery: checkoutAddressDeliveryBlock,
  CheckoutPayBar: checkoutPayBarBlock,
  PageNotice: pageNoticeBlock,
  CheckoutMemberCard: checkoutMemberCardBlock,
  CheckoutPriceDetail: checkoutPriceDetailBlock,
  OrderStatusHeader: orderStatusHeaderBlock,
  OrderRiderPanel: orderRiderPanelBlock,
  OrderInfoRows: orderInfoRowsBlock,
  OrderRewardEntry: orderRewardEntryBlock,
  AdSlot: adSlotBlock,
  OrderActionBar: orderActionBarBlock,
  OrderItem: orderItemBlock,
  OrderItemCorridor: orderItemCorridorBlock,
}

/** 骨架注册表键（primary、secondary、sheet）→ 完整骨架实例（含 render）。标注理由同 `blocks`。 */
export const templates: Record<string, Template<any>> = {
  search: searchTemplate,
  primary: primaryTemplate,
  secondary: secondaryTemplate,
  sheet: sheetTemplate,
}

/** 楼层/骨架契约名 → 该楼层/骨架的示例列表 */
export const demos: Record<string, Demo[]> = {
  SearchHeader:searchHeaderDemos,
  SearchContent:searchContentDemos,
  SearchTemplate:searchTemplateDemos,
  ProductGallery: productGalleryDemos,
  ProductSummary: productSummaryDemos,
  PromoBar: promoBarDemos,
  ServiceBar: serviceBarDemos,
  BottomActionBar: bottomActionBarDemos,
  PriceEstimate: priceEstimateDemos,
  PromoActivities: promoActivitiesDemos,
  CouponList: couponListDemos,
  ReviewArea: reviewAreaDemos,
  Faq: faqDemos,
  QualityTraceability: qualityTraceabilityDemos,
  SoulRecipe: soulRecipeDemos,
  IngredientNutrition: ingredientNutritionDemos,
  RichTextDetail: richTextDetailDemos,
  HomeHeader: homeHeaderDemos,
  HomeBanner: homeBannerDemos,
  HomeIconGrid: homeIconGridDemos,
  FrenzyFlashSale: frenzyFlashSaleDemos,
  FrenzyMindPrice: frenzyMindPriceDemos,
  HomeTodayFrenzy: homeTodayFrenzyDemos,
  HomeFeatures: homeFeaturesDemos,
  ProductWaterfall: productWaterfallDemos,
  CategoryHeader: categoryHeaderDemos,
  CategoryView: categoryViewDemos,
  CartHeader: cartHeaderDemos,
  CartItemGroup: cartItemGroupDemos,
  CartFrequentPurchase: cartFrequentPurchaseDemos,
  CartExchange: cartExchangeDemos,
  CartSettleBar: cartSettleBarDemos,
  ProfileHeader: profileHeaderDemos,
  ProfileBenefitBar: profileBenefitBarDemos,
  ProfileOrderBelt: profileOrderBeltDemos,
  ProfileAdRow: profileAdRowDemos,
  ProfileServiceGrid: profileServiceGridDemos,
  CheckoutAddressDelivery: checkoutAddressDeliveryDemos,
  CheckoutPayBar: checkoutPayBarDemos,
  PageNotice: pageNoticeDemos,
  CheckoutMemberCard: checkoutMemberCardDemos,
  CheckoutPriceDetail: checkoutPriceDetailDemos,
  OrderStatusHeader: orderStatusHeaderDemos,
  OrderRiderPanel: orderRiderPanelDemos,
  OrderInfoRows: orderInfoRowsDemos,
  OrderRewardEntry: orderRewardEntryDemos,
  AdSlot: adSlotDemos,
  OrderActionBar: orderActionBarDemos,
  OrderItem: orderItemDemos,
  OrderItemCorridor: orderItemCorridorDemos,
  PrimaryTemplate: primaryTemplateDemos,
  SecondaryTemplate: secondaryTemplateDemos,
  SheetTemplate: sheetTemplateDemos,
}

export {searchHeaderBlock,searchContentBlock,searchTemplate}
