// wrapIndex 不从这里重新导出（Track C）：`src/index.ts` 统一从 `./behavior/index.js` 导出这个
// 名字（Tabs/TabBar/Menu/SelectButton 共用同一份实现），这里再导出一遍会在 `export *` 桶里撞出
// TS2308。单测直接 `import { wrapIndex } from '../src/menu/Menu.js'`（深路径，Menu.tsx 顶部有
// 一份兼容性重新导出）。
export { Menu } from './Menu.js'
export type { MenuItemData, MenuProps } from './Menu.js'
export { menuContract } from './menu.contract.js'
export { demos as menuDemos } from './menu.demos.js'
