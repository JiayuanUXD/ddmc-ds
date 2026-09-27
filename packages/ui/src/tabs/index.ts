// wrapIndex 不从这里重新导出：menu/index.ts 已经导出了同名的纯函数（Menu 自己的方向键回绕算法），
// 两个模块都在 src/index.ts 里被 `export *`，同名会撞出 TS2308（重复导出歧义）——与
// tab-bar/index.ts 顶部注释同一个理由。单测直接 `import { wrapIndex } from '../src/tabs/Tabs.js'`
// （深路径），不需要它出现在公开桶里。
export { Tabs } from './Tabs.js'
export type { TabsProps, TabsItemData, TabsOrientation } from './Tabs.js'
export { tabsContract } from './tabs.contract.js'
export { demos as tabsDemos } from './tabs.demos.js'
