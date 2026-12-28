import { frenzyMindPriceDef } from './frenzy-mind-price/frenzy-mind-price.contract.js'
import { frenzyFlashSaleDef } from './frenzy-flash-sale/frenzy-flash-sale.contract.js'
import { cartFrequentPurchaseDef } from './cart-frequent-purchase/cart-frequent-purchase.contract.js'
import { paymentResultContentDef } from './payment-result-content/payment-result-content.contract.js'
import {cartExchangeDef} from './cart-exchange/cart-exchange.contract.js'
import {searchHeaderDef} from './search-header/search-header.contract.js'
import {searchContentDef} from './search-content/search-content.contract.js'
import {searchTemplateDef} from './templates/search/search.contract.js'
// node 安全入口（`@ddmc-ds/blocks/contracts`）：只导出楼层/骨架契约，供纯 node/tsx 脚本消费（清单
// 生成脚本 `pnpm manifest`、页面校验器 `pnpm check:pages` 等，阶段方案 §6）。这些脚本跑在 tsx/node
// 里，没有 Vite 的转换管线，帮不上 CSS/antd-mobile 的忙。
//
// 不要在这里导入任何楼层/骨架目录下的 `index.tsx`——那些会连带导入 `@ddmc-ds/ui`/`@ddmc-ds/biz`
// 的主入口（渲染要用到 `Icon`/`Pressable`/`AddToCartBar` 等），主入口间接 `import` antd-mobile；
// antd-mobile 的 CJS 版本内部逐组件 `require` 自己的 `.css`，纯 node 环境下会直接抛 `SyntaxError`
// （CSS 不是合法 JS）。这里改成直接从每个楼层/骨架的 `<name>.contract.ts` 导入定义数据，用
// `defineBlockContract`/`defineTemplateContract`（定义在 `define.ts`，同样节点安全）算出契约，
// 绕开各目录的 `index.tsx`，从源头避免碰到 antd-mobile。原理与 `packages/ui/src/contracts.ts`、
// `packages/biz/src/contracts.ts` 完全一致。
//
// `packages/blocks/src/index.ts`（主入口，给浏览器/Vite 环境用）的 `contracts` 直接从这里
// `export { contracts } from './contracts.js'` 重新导出，不再手写第二份数组。
import type { ZodRawShape } from 'zod'
import type { Contract } from '@ddmc-ds/ui/contracts'
import { bottomActionBarDef } from './bottom-action-bar/bottom-action-bar.contract.js'
import { cartHeaderDef } from './cart-header/cart-header.contract.js'
import { cartItemGroupDef } from './cart-item-group/cart-item-group.contract.js'
import { cartSettleBarDef } from './cart-settle-bar/cart-settle-bar.contract.js'
import { categoryHeaderDef } from './category-header/category-header.contract.js'
import { categoryViewDef } from './category-view/category-view.contract.js'
import { checkoutAddressDeliveryDef } from './checkout-address-delivery/checkout-address-delivery.contract.js'
import { checkoutPayBarDef } from './checkout-pay-bar/checkout-pay-bar.contract.js'
import { checkoutMemberCardDef } from './checkout-member-card/checkout-member-card.contract.js'
import { checkoutPriceDetailDef } from './checkout-price-detail/checkout-price-detail.contract.js'
import { pageNoticeDef } from './page-notice/page-notice.contract.js'
import { couponListDef } from './coupon-list/coupon-list.contract.js'
import type { BlockContract, TemplateContract } from './define.js'
import { faqDef } from './faq/faq.contract.js'
import { homeBannerDef } from './home-banner/home-banner.contract.js'
import { homeFeaturesDef } from './home-features/home-features.contract.js'
import { homeHeaderDef } from './home-header/home-header.contract.js'
import { homeIconGridDef } from './home-icon-grid/home-icon-grid.contract.js'
import { homeTodayFrenzyDef } from './home-today-frenzy/home-today-frenzy.contract.js'
import { ingredientNutritionDef } from './ingredient-nutrition/ingredient-nutrition.contract.js'
import { orderStatusHeaderDef } from './order-status-header/order-status-header.contract.js'
import { orderRiderPanelDef } from './order-rider-panel/order-rider-panel.contract.js'
import { orderInfoRowsDef } from './order-info-rows/order-info-rows.contract.js'
import { orderRewardEntryDef } from './order-reward-entry/order-reward-entry.contract.js'
import { adSlotDef } from './ad-slot/ad-slot.contract.js'
import { orderActionBarDef } from './order-action-bar/order-action-bar.contract.js'
import { orderItemDef } from './order-item/order-item.contract.js'
import { orderItemCorridorDef } from './order-item-corridor/order-item-corridor.contract.js'
import { messageCenterHeaderDef } from './message-center-header/message-center-header.contract.js'
import { messageListDef } from './message-list/message-list.contract.js'
import { addressHeaderDef } from './address-header/address-header.contract.js'
import { addressSectionListDef } from './address-section-list/address-section-list.contract.js'
import { orderListHeaderDef } from './order-list-header/order-list-header.contract.js'
import { orderCardListDef } from './order-card-list/order-card-list.contract.js'
import { paySuccessHeaderDef } from './pay-success-header/pay-success-header.contract.js'
import { paySuccessBenefitsDef } from './pay-success-benefits/pay-success-benefits.contract.js'
import { couponCenterHeaderDef } from './coupon-center-header/coupon-center-header.contract.js'
import { couponCenterListDef } from './coupon-center-list/coupon-center-list.contract.js'
import { couponCenterFooterDef } from './coupon-center-footer/coupon-center-footer.contract.js'
import { reviewFilterHeaderDef } from './review-filter-header/review-filter-header.contract.js'
import { reviewFeedListDef } from './review-feed-list/review-feed-list.contract.js'
import { serviceCenterHeaderDef } from './service-center-header/service-center-header.contract.js'
import { serviceCenterBodyDef } from './service-center-body/service-center-body.contract.js'
import { serviceCenterFooterDef } from './service-center-footer/service-center-footer.contract.js'
import { greenCardHeaderDef } from './green-card-header/green-card-header.contract.js'
import { greenCardBenefitsDef } from './green-card-benefits/green-card-benefits.contract.js'
import { greenCardTabBarDef } from './green-card-tab-bar/green-card-tab-bar.contract.js'
import { qualityChannelHeaderDef } from './quality-channel-header/quality-channel-header.contract.js'
import { qualityChannelFeedDef } from './quality-channel-feed/quality-channel-feed.contract.js'
import { aiButlerChatDef } from './ai-butler-chat/ai-butler-chat.contract.js'
import { aiButlerInputBarDef } from './ai-butler-input-bar/ai-butler-input-bar.contract.js'
import { frenzyHeroHeaderDef } from './frenzy-hero-header/frenzy-hero-header.contract.js'
import { frenzyDealListDef } from './frenzy-deal-list/frenzy-deal-list.contract.js'
import { newArrivalsHeaderDef } from './new-arrivals-header/new-arrivals-header.contract.js'
import { promoGatherHeaderDef } from './promo-gather-header/promo-gather-header.contract.js'
import { promoGatherFooterDef } from './promo-gather-footer/promo-gather-footer.contract.js'
import { homeModalCardDef } from './home-modal-card/home-modal-card.contract.js'
import { categoryAllPanelDef } from './category-all-panel/category-all-panel.contract.js'
import { categoryL3ExpandedDef } from './category-l3-expanded/category-l3-expanded.contract.js'
import { recommendMatchGridDef } from './recommend-match-grid/recommend-match-grid.contract.js'
import { orderAppendCardDef } from './order-append-card/order-append-card.contract.js'
import { orderMapBannerDef } from './order-map-banner/order-map-banner.contract.js'
import { profileMemberHeaderDef } from './profile-member-header/profile-member-header.contract.js'
import { skuSelectPanelDef } from './sku-select-panel/sku-select-panel.contract.js'
import { productComboSectionDef } from './product-combo-section/product-combo-section.contract.js'
import { miniProductFeedDef } from './mini-product-feed/mini-product-feed.contract.js'
import { cartAmountDetailDef } from './cart-amount-detail/cart-amount-detail.contract.js'
import { cartGatherPanelDef } from './cart-gather-panel/cart-gather-panel.contract.js'
import { addressSelectSheetDef } from './address-select-sheet/address-select-sheet.contract.js'
import { deliveryTimeSheetDef } from './delivery-time-sheet/delivery-time-sheet.contract.js'
import { orderRemarkSheetDef } from './order-remark-sheet/order-remark-sheet.contract.js'
import { checkoutItemsSheetDef } from './checkout-items-sheet/checkout-items-sheet.contract.js'
import { supermarketHeaderDef } from './supermarket-header/supermarket-header.contract.js'
import { supermarketHeroDef } from './supermarket-hero/supermarket-hero.contract.js'
import { supermarketCategoriesDef } from './supermarket-categories/supermarket-categories.contract.js'
import { supermarketFeedDef } from './supermarket-feed/supermarket-feed.contract.js'
import { supermarketFloatingDef } from './supermarket-floating/supermarket-floating.contract.js'
import { draftBlockContract } from './draft-block/draft-block.contract.js'
import { dialogDef } from './templates/dialog/dialog.contract.js'
import { priceEstimateDef } from './price-estimate/price-estimate.contract.js'
import { productQualityDetailDef } from './product-quality-detail/product-quality-detail.contract.js'
import { productGalleryDef } from './product-gallery/product-gallery.contract.js'
import { productSummaryDef } from './product-summary/product-summary.contract.js'
import { productWaterfallDef } from './product-waterfall/product-waterfall.contract.js'
import { profileAdRowDef } from './profile-ad-row/profile-ad-row.contract.js'
import { profileBenefitBarDef } from './profile-benefit-bar/profile-benefit-bar.contract.js'
import { profileHeaderDef } from './profile-header/profile-header.contract.js'
import { profileOrderBeltDef } from './profile-order-belt/profile-order-belt.contract.js'
import { profileServiceGridDef } from './profile-service-grid/profile-service-grid.contract.js'
import { promoActivitiesDef } from './promo-activities/promo-activities.contract.js'
import { promoBarDef } from './promo-bar/promo-bar.contract.js'
import { qualityTraceabilityDef } from './quality-traceability/quality-traceability.contract.js'
import { reviewAreaDef } from './review-area/review-area.contract.js'
import { richTextDetailDef } from './rich-text-detail/rich-text-detail.contract.js'
import { serviceBarDef } from './service-bar/service-bar.contract.js'
import { soulRecipeDef } from './soul-recipe/soul-recipe.contract.js'
import { primaryDef } from './templates/primary/primary.contract.js'
import { secondaryDef } from './templates/secondary/secondary.contract.js'
import { sheetDef } from './templates/sheet/sheet.contract.js'
import { defineBlockContract, defineTemplateContract } from './define.js'

export * from './define.js'

export const productGalleryContract = defineBlockContract(productGalleryDef)
export const productSummaryContract = defineBlockContract(productSummaryDef)
export const promoBarContract = defineBlockContract(promoBarDef)
export const serviceBarContract = defineBlockContract(serviceBarDef)
export const bottomActionBarContract = defineBlockContract(bottomActionBarDef)
export const priceEstimateContract = defineBlockContract(priceEstimateDef)
export const promoActivitiesContract = defineBlockContract(promoActivitiesDef)
export const couponListContract = defineBlockContract(couponListDef)
export const reviewAreaContract = defineBlockContract(reviewAreaDef)
export const faqContract = defineBlockContract(faqDef)
export const qualityTraceabilityContract = defineBlockContract(qualityTraceabilityDef)
export const soulRecipeContract = defineBlockContract(soulRecipeDef)
export const ingredientNutritionContract = defineBlockContract(ingredientNutritionDef)
export const richTextDetailContract = defineBlockContract(richTextDetailDef)
export const homeHeaderContract = defineBlockContract(homeHeaderDef)
export const homeBannerContract = defineBlockContract(homeBannerDef)
export const homeIconGridContract = defineBlockContract(homeIconGridDef)
export const homeTodayFrenzyContract = defineBlockContract(homeTodayFrenzyDef)
export const homeFeaturesContract = defineBlockContract(homeFeaturesDef)
export const productWaterfallContract = defineBlockContract(productWaterfallDef)
export const categoryHeaderContract = defineBlockContract(categoryHeaderDef)
export const categoryViewContract = defineBlockContract(categoryViewDef)
export const cartHeaderContract = defineBlockContract(cartHeaderDef)
export const cartFrequentPurchaseContract = defineBlockContract(cartFrequentPurchaseDef)
export const cartExchangeContract=defineBlockContract(cartExchangeDef)
export const cartItemGroupContract = defineBlockContract(cartItemGroupDef)
export const cartSettleBarContract = defineBlockContract(cartSettleBarDef)
export const profileHeaderContract = defineBlockContract(profileHeaderDef)
export const profileBenefitBarContract = defineBlockContract(profileBenefitBarDef)
export const profileOrderBeltContract = defineBlockContract(profileOrderBeltDef)
export const profileAdRowContract = defineBlockContract(profileAdRowDef)
export const profileServiceGridContract = defineBlockContract(profileServiceGridDef)
export const checkoutAddressDeliveryContract = defineBlockContract(checkoutAddressDeliveryDef)
export const checkoutPayBarContract = defineBlockContract(checkoutPayBarDef)
export const pageNoticeContract = defineBlockContract(pageNoticeDef)
export const checkoutMemberCardContract = defineBlockContract(checkoutMemberCardDef)
export const checkoutPriceDetailContract = defineBlockContract(checkoutPriceDetailDef)
export const orderStatusHeaderContract = defineBlockContract(orderStatusHeaderDef)
export const orderRiderPanelContract = defineBlockContract(orderRiderPanelDef)
export const orderInfoRowsContract = defineBlockContract(orderInfoRowsDef)
export const orderRewardEntryContract = defineBlockContract(orderRewardEntryDef)
export const adSlotContract = defineBlockContract(adSlotDef)
export const orderActionBarContract = defineBlockContract(orderActionBarDef)
export const orderItemContract = defineBlockContract(orderItemDef)
export const orderItemCorridorContract = defineBlockContract(orderItemCorridorDef)
export const messageCenterHeaderContract = defineBlockContract(messageCenterHeaderDef)
export const messageListContract = defineBlockContract(messageListDef)
export const addressHeaderContract = defineBlockContract(addressHeaderDef)
export const addressSectionListContract = defineBlockContract(addressSectionListDef)
export const orderListHeaderContract = defineBlockContract(orderListHeaderDef)
export const orderCardListContract = defineBlockContract(orderCardListDef)
export const paySuccessHeaderContract = defineBlockContract(paySuccessHeaderDef)
export const paySuccessBenefitsContract = defineBlockContract(paySuccessBenefitsDef)
export const couponCenterHeaderContract = defineBlockContract(couponCenterHeaderDef)
export const couponCenterListContract = defineBlockContract(couponCenterListDef)
export const couponCenterFooterContract = defineBlockContract(couponCenterFooterDef)
export const reviewFilterHeaderContract = defineBlockContract(reviewFilterHeaderDef)
export const reviewFeedListContract = defineBlockContract(reviewFeedListDef)
export const serviceCenterHeaderContract = defineBlockContract(serviceCenterHeaderDef)
export const serviceCenterBodyContract = defineBlockContract(serviceCenterBodyDef)
export const serviceCenterFooterContract = defineBlockContract(serviceCenterFooterDef)
export const greenCardHeaderContract = defineBlockContract(greenCardHeaderDef)
export const greenCardBenefitsContract = defineBlockContract(greenCardBenefitsDef)
export const greenCardTabBarContract = defineBlockContract(greenCardTabBarDef)
export const qualityChannelHeaderContract = defineBlockContract(qualityChannelHeaderDef)
export const qualityChannelFeedContract = defineBlockContract(qualityChannelFeedDef)
export const aiButlerChatContract = defineBlockContract(aiButlerChatDef)
export const aiButlerInputBarContract = defineBlockContract(aiButlerInputBarDef)
export const frenzyHeroHeaderContract = defineBlockContract(frenzyHeroHeaderDef)
export const frenzyDealListContract = defineBlockContract(frenzyDealListDef)
export const newArrivalsHeaderContract = defineBlockContract(newArrivalsHeaderDef)
export const promoGatherHeaderContract = defineBlockContract(promoGatherHeaderDef)
export const promoGatherFooterContract = defineBlockContract(promoGatherFooterDef)
export const homeModalCardContract = defineBlockContract(homeModalCardDef)
export const categoryAllPanelContract = defineBlockContract(categoryAllPanelDef)
export const categoryL3ExpandedContract = defineBlockContract(categoryL3ExpandedDef)
export const recommendMatchGridContract = defineBlockContract(recommendMatchGridDef)
export const orderAppendCardContract = defineBlockContract(orderAppendCardDef)
export const orderMapBannerContract = defineBlockContract(orderMapBannerDef)
export const profileMemberHeaderContract = defineBlockContract(profileMemberHeaderDef)
export const skuSelectPanelContract = defineBlockContract(skuSelectPanelDef)
export const productComboSectionContract = defineBlockContract(productComboSectionDef)
export const miniProductFeedContract = defineBlockContract(miniProductFeedDef)
export const cartAmountDetailContract = defineBlockContract(cartAmountDetailDef)
export const cartGatherPanelContract = defineBlockContract(cartGatherPanelDef)
export const addressSelectSheetContract = defineBlockContract(addressSelectSheetDef)
export const deliveryTimeSheetContract = defineBlockContract(deliveryTimeSheetDef)
export const orderRemarkSheetContract = defineBlockContract(orderRemarkSheetDef)
export const checkoutItemsSheetContract = defineBlockContract(checkoutItemsSheetDef)
export const supermarketHeaderContract = defineBlockContract(supermarketHeaderDef)
export const supermarketHeroContract = defineBlockContract(supermarketHeroDef)
export const supermarketCategoriesContract = defineBlockContract(supermarketCategoriesDef)
export const supermarketFeedContract = defineBlockContract(supermarketFeedDef)
export const supermarketFloatingContract = defineBlockContract(supermarketFloatingDef)
export { draftBlockContract }

export const primaryContract = defineTemplateContract(primaryDef)
export const secondaryContract = defineTemplateContract(secondaryDef)
export const sheetContract = defineTemplateContract(sheetDef)
export const dialogContract = defineTemplateContract(dialogDef)

/** 楼层类型（契约名，与楼层注册表键一致）→ 该楼层的契约 */
export const frenzyFlashSaleContract = defineBlockContract(frenzyFlashSaleDef)

export const frenzyMindPriceContract = defineBlockContract(frenzyMindPriceDef)

export const blockContracts: Record<string, BlockContract<ZodRawShape>> = {
  PaymentResultContent: defineBlockContract(paymentResultContentDef),
  SearchHeader: defineBlockContract(searchHeaderDef),
  SearchContent: defineBlockContract(searchContentDef),
  ProductQualityDetail: defineBlockContract(productQualityDetailDef),
  ProductGallery: productGalleryContract,
  ProductSummary: productSummaryContract,
  PromoBar: promoBarContract,
  ServiceBar: serviceBarContract,
  BottomActionBar: bottomActionBarContract,
  PriceEstimate: priceEstimateContract,
  PromoActivities: promoActivitiesContract,
  CouponList: couponListContract,
  ReviewArea: reviewAreaContract,
  Faq: faqContract,
  QualityTraceability: qualityTraceabilityContract,
  SoulRecipe: soulRecipeContract,
  IngredientNutrition: ingredientNutritionContract,
  RichTextDetail: richTextDetailContract,
  HomeHeader: homeHeaderContract,
  HomeBanner: homeBannerContract,
  HomeIconGrid: homeIconGridContract,
  FrenzyFlashSale: frenzyFlashSaleContract,
  FrenzyMindPrice: frenzyMindPriceContract,
  HomeTodayFrenzy: homeTodayFrenzyContract,
  HomeFeatures: homeFeaturesContract,
  ProductWaterfall: productWaterfallContract,
  CategoryHeader: categoryHeaderContract,
  CategoryView: categoryViewContract,
  CartHeader: cartHeaderContract,
  CartItemGroup: cartItemGroupContract,
  CartFrequentPurchase: cartFrequentPurchaseContract,
  CartExchange: cartExchangeContract,
  CartSettleBar: cartSettleBarContract,
  ProfileHeader: profileHeaderContract,
  ProfileBenefitBar: profileBenefitBarContract,
  ProfileOrderBelt: profileOrderBeltContract,
  ProfileAdRow: profileAdRowContract,
  ProfileServiceGrid: profileServiceGridContract,
  CheckoutAddressDelivery: checkoutAddressDeliveryContract,
  CheckoutPayBar: checkoutPayBarContract,
  PageNotice: pageNoticeContract,
  CheckoutMemberCard: checkoutMemberCardContract,
  CheckoutPriceDetail: checkoutPriceDetailContract,
  OrderStatusHeader: orderStatusHeaderContract,
  OrderRiderPanel: orderRiderPanelContract,
  OrderInfoRows: orderInfoRowsContract,
  OrderRewardEntry: orderRewardEntryContract,
  AdSlot: adSlotContract,
  OrderActionBar: orderActionBarContract,
  OrderItem: orderItemContract,
  OrderItemCorridor: orderItemCorridorContract,
  MessageCenterHeader: messageCenterHeaderContract,
  MessageList: messageListContract,
  AddressHeader: addressHeaderContract,
  AddressSectionList: addressSectionListContract,
  OrderListHeader: orderListHeaderContract,
  OrderCardList: orderCardListContract,
  PaySuccessHeader: paySuccessHeaderContract,
  PaySuccessBenefits: paySuccessBenefitsContract,
  CouponCenterHeader: couponCenterHeaderContract,
  CouponCenterList: couponCenterListContract,
  CouponCenterFooter: couponCenterFooterContract,
  ReviewFilterHeader: reviewFilterHeaderContract,
  ReviewFeedList: reviewFeedListContract,
  ServiceCenterHeader: serviceCenterHeaderContract,
  ServiceCenterBody: serviceCenterBodyContract,
  ServiceCenterFooter: serviceCenterFooterContract,
  GreenCardHeader: greenCardHeaderContract,
  GreenCardBenefits: greenCardBenefitsContract,
  GreenCardTabBar: greenCardTabBarContract,
  QualityChannelHeader: qualityChannelHeaderContract,
  QualityChannelFeed: qualityChannelFeedContract,
  AiButlerChat: aiButlerChatContract,
  AiButlerInputBar: aiButlerInputBarContract,
  FrenzyHeroHeader: frenzyHeroHeaderContract,
  FrenzyDealList: frenzyDealListContract,
  NewArrivalsHeader: newArrivalsHeaderContract,
  PromoGatherHeader: promoGatherHeaderContract,
  PromoGatherFooter: promoGatherFooterContract,
  HomeModalCard: homeModalCardContract,
  CategoryAllPanel: categoryAllPanelContract,
  CategoryL3Expanded: categoryL3ExpandedContract,
  RecommendMatchGrid: recommendMatchGridContract,
  OrderAppendCard: orderAppendCardContract,
  OrderMapBanner: orderMapBannerContract,
  ProfileMemberHeader: profileMemberHeaderContract,
  SkuSelectPanel: skuSelectPanelContract,
  ProductComboSection: productComboSectionContract,
  MiniProductFeed: miniProductFeedContract,
  CartAmountDetail: cartAmountDetailContract,
  CartGatherPanel: cartGatherPanelContract,
  AddressSelectSheet: addressSelectSheetContract,
  DeliveryTimeSheet: deliveryTimeSheetContract,
  OrderRemarkSheet: orderRemarkSheetContract,
  CheckoutItemsSheet: checkoutItemsSheetContract,
  SupermarketHeader: supermarketHeaderContract,
  SupermarketHero: supermarketHeroContract,
  SupermarketCategories: supermarketCategoriesContract,
  SupermarketFeed: supermarketFeedContract,
  SupermarketFloating: supermarketFloatingContract,
  DraftBlock: draftBlockContract,
}

/** 骨架注册表键（primary、secondary、sheet、dialog）→ 该骨架的契约 */
export const templateContracts: Record<string, TemplateContract<ZodRawShape>> = {
  search: defineTemplateContract(searchTemplateDef),
  primary: primaryContract,
  secondary: secondaryContract,
  sheet: sheetContract,
  dialog: dialogContract,
}

/** 本包全部楼层 + 骨架的契约，供 node 端工具消费（清单生成脚本、页面校验器等） */
export const contracts: Contract<ZodRawShape>[] = [...Object.values(blockContracts), ...Object.values(templateContracts)]
