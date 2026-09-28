import type { Demo } from './contract/index.js'
import { badgeDemos } from './badge/index.js'
import { buttonDemos } from './button/index.js'
import { cartButtonDemos } from './cart-button/index.js'
import { cellDemos } from './cell/index.js'
import { dialogDemos } from './dialog/index.js'
import { frenzyPriceTagDemos } from './frenzy-price-tag/index.js'
import { homeIndicatorDemos } from './home-indicator/index.js'
import { iconDemos } from './icon/index.js'
import { imageViewerDemos } from './image-viewer/index.js'
import { infiniteScrollDemos } from './infinite-scroll/index.js'
import { inputDemos } from './input/index.js'
import { keyboardDemos } from './keyboard/index.js'
import { locationBarDemos } from './location-bar/index.js'
import { menuDemos } from './menu/index.js'
import { navBarDemos } from './nav-bar/index.js'
import { notificationDemos } from './notification/index.js'
import { noticeBarDemos } from './notice-bar/index.js'
import { pressableDemos } from './pressable/index.js'
import { priceTextTagDemos } from './price-text-tag/index.js'
import { productImageTagDemos } from './product-image-tag/index.js'
import { quantityControlDemos } from './quantity-control/index.js'
import { segmentedFilterDemos } from './segmented-filter/index.js'
import { selectButtonDemos } from './select-button/index.js'
import { sheetDemos } from './sheet/index.js'
import { squircleDemos } from './squircle/index.js'
import { statusBarDemos } from './status-bar/index.js'
import { stepperDemos } from './stepper/index.js'
import { swiperDemos } from './swiper/index.js'
import { switchDemos } from './switch/index.js'
import { tabBarDemos } from './tab-bar/index.js'
import { tabsDemos } from './tabs/index.js'
import { tagDemos } from './tag/index.js'
import { textAreaDemos } from './text-area/index.js'
import { titleTagDemos } from './title-tag/index.js'
import { toastDemos } from './toast/index.js'

export * from './contract/index.js'
export * from './behavior/index.js'
export * from './icon/index.js'
export * from './squircle/index.js'
export * from './badge/index.js'
export * from './button/index.js'
export * from './cart-button/index.js'
export * from './layered-image.js'
export * from './pressable/index.js'
export * from './dialog/index.js'
export * from './menu/index.js'
export * from './quantity-control/index.js'
export * from './stepper/index.js'
export * from './select-button/index.js'
export * from './switch/index.js'
export * from './tag/index.js'
export * from './title-tag/index.js'
export * from './product-image-tag/index.js'
export * from './frenzy-price-tag/index.js'
export * from './price-text-tag/index.js'
export * from './cell/index.js'
export * from './nav-bar/index.js'
export * from './notice-bar/index.js'
export * from './notification/index.js'
export * from './status-bar/index.js'
export * from './home-indicator/index.js'
export * from './input/index.js'
export * from './text-area/index.js'
export * from './keyboard/index.js'
export * from './device/index.js'
export * from './sheet/index.js'
export * from './toast/index.js'
export * from './tab-bar/index.js'
export * from './location-bar/index.js'
export * from './tabs/index.js'
export * from './segmented-filter/index.js'
export * from './swiper/index.js'
export * from './image-viewer/index.js'
export * from './infinite-scroll/index.js'

/** 本包全部组件的契约（与 node 安全入口 `@ddmc-ds/ui/contracts` 是同一份，不重复维护） */
export { contracts } from './contracts.js'

/** 组件英文名 → 该组件的示例列表 */
export const demos: Record<string, Demo[]> = {
  Icon: iconDemos,
  Squircle: squircleDemos,
  Badge: badgeDemos,
  Button: buttonDemos,
  CartButton: cartButtonDemos,
  Pressable: pressableDemos,
  QuantityControl: quantityControlDemos,
  Stepper: stepperDemos,
  SelectButton: selectButtonDemos,
  Switch: switchDemos,
  Tag: tagDemos,
  TitleTag: titleTagDemos,
  ProductImageTag: productImageTagDemos,
  FrenzyPriceTag: frenzyPriceTagDemos,
  PriceTextTag: priceTextTagDemos,
  Cell: cellDemos,
  NavBar: navBarDemos,
  NoticeBar: noticeBarDemos,
  Notification: notificationDemos,
  StatusBar: statusBarDemos,
  HomeIndicator: homeIndicatorDemos,
  Sheet: sheetDemos,
  Toast: toastDemos,
  Dialog: dialogDemos,
  Menu: menuDemos,
  TabBar: tabBarDemos,
  LocationBar: locationBarDemos,
  Tabs: tabsDemos,
  SegmentedFilter: segmentedFilterDemos,
  Input: inputDemos,
  TextArea: textAreaDemos,
  Keyboard: keyboardDemos,
  Swiper: swiperDemos,
  ImageViewer: imageViewerDemos,
  InfiniteScroll: infiniteScrollDemos,
}
