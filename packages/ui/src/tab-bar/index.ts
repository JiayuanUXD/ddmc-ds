// wrapIndex 不从这里重新导出：menu/index.ts 已经导出了同名的纯函数（Menu 自己的方向键回绕算法），
// 两个模块都在 src/index.ts 里被 `export *`，同名会撞出 TS2308（重复导出歧义）。TabBar 的
// wrapIndex 是内部实现细节，只为了单测能直接验证边界数学而导出（见 TabBar.tsx 顶部注释），单测直接
// `import { wrapIndex } from '../src/tab-bar/TabBar.js'`（深路径），不需要它出现在公开桶里。
export { TabBar } from './TabBar.js'
export type { TabBarProps, TabBarItemData, TabBarBadgeData, TabBarIconAssetKey } from './TabBar.js'
export { tabBarContract } from './tab-bar.contract.js'
export { demos as tabBarDemos } from './tab-bar.demos.js'
