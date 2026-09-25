import type { Demo } from '@ddmc-ds/ui'
import { bottomActionBarBlock, demos as bottomActionBarDemos } from './bottom-action-bar/index.js'
import { productGalleryBlock, demos as productGalleryDemos } from './product-gallery/index.js'
import { productSummaryBlock, demos as productSummaryDemos } from './product-summary/index.js'
import { promoBarBlock, demos as promoBarDemos } from './promo-bar/index.js'
import { serviceBarBlock, demos as serviceBarDemos } from './service-bar/index.js'
import { secondaryTemplate, demos as secondaryTemplateDemos } from './templates/secondary/index.js'
import { sheetTemplate, demos as sheetTemplateDemos } from './templates/sheet/index.js'

export * from './contracts.js'

export { productGalleryBlock, productSummaryBlock, promoBarBlock, serviceBarBlock, bottomActionBarBlock, secondaryTemplate, sheetTemplate }

/** 楼层类型（与契约名一致）→ 完整楼层实例（含 render） */
export const blocks = {
  ProductGallery: productGalleryBlock,
  ProductSummary: productSummaryBlock,
  PromoBar: promoBarBlock,
  ServiceBar: serviceBarBlock,
  BottomActionBar: bottomActionBarBlock,
}

/** 骨架注册表键（secondary、sheet）→ 完整骨架实例（含 render） */
export const templates = {
  secondary: secondaryTemplate,
  sheet: sheetTemplate,
}

/** 楼层/骨架契约名 → 该楼层/骨架的示例列表 */
export const demos: Record<string, Demo[]> = {
  ProductGallery: productGalleryDemos,
  ProductSummary: productSummaryDemos,
  PromoBar: promoBarDemos,
  ServiceBar: serviceBarDemos,
  BottomActionBar: bottomActionBarDemos,
  SecondaryTemplate: secondaryTemplateDemos,
  SheetTemplate: sheetTemplateDemos,
}
