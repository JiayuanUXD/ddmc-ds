import type { ZodRawShape } from 'zod'
import type { Contract, Demo } from './contract/index.js'
import { buttonContract, buttonDemos } from './button/index.js'
import { cellContract, cellDemos } from './cell/index.js'
import { homeIndicatorContract, homeIndicatorDemos } from './home-indicator/index.js'
import { iconContract, iconDemos } from './icon/index.js'
import { navBarContract, navBarDemos } from './nav-bar/index.js'
import { sheetContract, sheetDemos } from './sheet/index.js'
import { squircleContract, squircleDemos } from './squircle/index.js'
import { statusBarContract, statusBarDemos } from './status-bar/index.js'
import { tagContract, tagDemos } from './tag/index.js'
import { titleTagContract, titleTagDemos } from './title-tag/index.js'
import { toastContract, toastDemos } from './toast/index.js'

export * from './contract/index.js'
export * from './icon/index.js'
export * from './squircle/index.js'
export * from './button/index.js'
export * from './tag/index.js'
export * from './title-tag/index.js'
export * from './cell/index.js'
export * from './nav-bar/index.js'
export * from './status-bar/index.js'
export * from './home-indicator/index.js'
export * from './device/index.js'
export * from './sheet/index.js'
export * from './toast/index.js'

/** 本包全部组件的契约，供文档站/校验器/清单生成脚本消费 */
export const contracts: Contract<ZodRawShape>[] = [
  iconContract,
  squircleContract,
  buttonContract,
  tagContract,
  titleTagContract,
  cellContract,
  navBarContract,
  statusBarContract,
  homeIndicatorContract,
  sheetContract,
  toastContract,
]

/** 组件英文名 → 该组件的示例列表 */
export const demos: Record<string, Demo[]> = {
  Icon: iconDemos,
  Squircle: squircleDemos,
  Button: buttonDemos,
  Tag: tagDemos,
  TitleTag: titleTagDemos,
  Cell: cellDemos,
  NavBar: navBarDemos,
  StatusBar: statusBarDemos,
  HomeIndicator: homeIndicatorDemos,
  Sheet: sheetDemos,
  Toast: toastDemos,
}
