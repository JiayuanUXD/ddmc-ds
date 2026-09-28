// node 安全入口（`@ddmc-ds/ui/contracts`）：只导出组件契约、契约辅助函数与不依赖 antd-mobile/CSS
// 的取值工具，给纯 node 端工具用（阶段方案 §6 的清单生成脚本 `pnpm manifest`、页面校验器等；
// 这些跑在 tsx/node 里，没有 Vite 的转换管线，帮不上 CSS/antd-mobile 的忙）。
//
// 不要在这里 `export *` 各组件目录下的 `index.ts`——那些会连带导出组件实现（`Sheet`、`Toast` 等），
// 而组件实现 `import 'antd-mobile'` 和各自的 `.css`；antd-mobile 没有 package.json "exports" 字段，
// "main" 指向 `./cjs/index.js`，内部逐组件 `require` 自己的 `.css`，纯 node 环境下会直接抛
// `SyntaxError`（CSS 不是合法 JS）。这里改成直接从每个组件的 `<name>.contract.ts` 导入，
// 绕开各组件目录的 `index.ts`，从源头避免碰到 antd-mobile。
//
// `packages/ui/src/index.ts`（主入口，给浏览器/Vite 环境用）的 `contracts` 直接从这里
// `export { contracts } from './contracts.js'` 重新导出，不重复维护第二份数组。node 环境如果要经过
// Vitest 跑主入口（比如 SSR 测试），改用 `@ddmc-ds/ui/vitest-preset`（见 packages/ui/README.md），
// 而不是这个入口。
import type { ZodRawShape } from 'zod'
import type { Contract } from './contract/index.js'
import { badgeContract, badgeDataSchema } from './badge/badge.contract.js'
import { buttonContract } from './button/button.contract.js'
import { cartButtonContract } from './cart-button/cart-button.contract.js'
import { cellContract } from './cell/cell.contract.js'
import { dialogContract } from './dialog/dialog.contract.js'
import { frenzyPriceTagContract } from './frenzy-price-tag/frenzy-price-tag.contract.js'
import { homeIndicatorContract } from './home-indicator/home-indicator.contract.js'
import { iconContract } from './icon/icon.contract.js'
import { imageViewerContract } from './image-viewer/image-viewer.contract.js'
import { infiniteScrollContract } from './infinite-scroll/infinite-scroll.contract.js'
import { inputContract } from './input/input.contract.js'
import { keyboardContract } from './keyboard/keyboard.contract.js'
import { locationBarContract } from './location-bar/location-bar.contract.js'
import { menuContract } from './menu/menu.contract.js'
import { navBarContract } from './nav-bar/nav-bar.contract.js'
import { notificationContract } from './notification/notification.contract.js'
import { noticeBarContract } from './notice-bar/notice-bar.contract.js'
import { pressableContract } from './pressable/pressable.contract.js'
import { priceTextTagContract } from './price-text-tag/price-text-tag.contract.js'
import { productImageTagContract } from './product-image-tag/product-image-tag.contract.js'
import { quantityControlContract } from './quantity-control/quantity-control.contract.js'
import { segmentedFilterContract } from './segmented-filter/segmented-filter.contract.js'
import { selectButtonContract } from './select-button/select-button.contract.js'
import { sheetContract } from './sheet/sheet.contract.js'
import { squircleContract } from './squircle/squircle.contract.js'
import { statusBarContract } from './status-bar/status-bar.contract.js'
import { stepperContract } from './stepper/stepper.contract.js'
import { swiperContract } from './swiper/swiper.contract.js'
import { switchContract } from './switch/switch.contract.js'
import { tabBarContract } from './tab-bar/tab-bar.contract.js'
import { tabsContract } from './tabs/tabs.contract.js'
import { tagContract } from './tag/tag.contract.js'
import { textAreaContract } from './text-area/text-area.contract.js'
import { titleTagContract } from './title-tag/title-tag.contract.js'
import { toastContract } from './toast/toast.contract.js'

export * from './contract/index.js'
export * from './token-values.js'
export {
  badgeContract,
  badgeDataSchema,
  buttonContract,
  cartButtonContract,
  cellContract,
  dialogContract,
  frenzyPriceTagContract,
  homeIndicatorContract,
  iconContract,
  imageViewerContract,
  infiniteScrollContract,
  inputContract,
  keyboardContract,
  locationBarContract,
  menuContract,
  navBarContract,
  notificationContract,
  noticeBarContract,
  pressableContract,
  priceTextTagContract,
  productImageTagContract,
  quantityControlContract,
  segmentedFilterContract,
  selectButtonContract,
  sheetContract,
  squircleContract,
  statusBarContract,
  stepperContract,
  swiperContract,
  switchContract,
  tabBarContract,
  tabsContract,
  tagContract,
  textAreaContract,
  titleTagContract,
  toastContract,
}

/** 本包全部组件的契约；`src/index.ts` 的 `contracts` 直接从这里重新导出，不重复维护第二份数组 */
export const contracts: Contract<ZodRawShape>[] = [
  iconContract,
  squircleContract,
  badgeContract,
  buttonContract,
  cartButtonContract,
  pressableContract,
  dialogContract,
  menuContract,
  tagContract,
  titleTagContract,
  productImageTagContract,
  frenzyPriceTagContract,
  priceTextTagContract,
  cellContract,
  navBarContract,
  noticeBarContract,
  notificationContract,
  statusBarContract,
  homeIndicatorContract,
  sheetContract,
  toastContract,
  quantityControlContract,
  stepperContract,
  selectButtonContract,
  switchContract,
  tabBarContract,
  locationBarContract,
  tabsContract,
  segmentedFilterContract,
  inputContract,
  textAreaContract,
  keyboardContract,
  swiperContract,
  imageViewerContract,
  infiniteScrollContract,
]
