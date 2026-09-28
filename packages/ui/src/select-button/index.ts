// nextEnabledIndex 不从这里重新导出（Track C）：`src/index.ts` 统一从 `./behavior/index.js` 导出
// 这个名字（与 Tabs/TabBar/Menu 共用的 wrapIndex 同一份实现，见 behavior/roving-focus.ts），这里
// 再导出一遍会在 `export *` 桶里撞出 TS2308。单测直接
// `import { nextEnabledIndex } from '../src/select-button/SelectButton.js'`（深路径，
// SelectButton.tsx 顶部有一份兼容性重新导出）。
export { SelectButton } from './SelectButton.js'
export type { SelectButtonOptionData, SelectButtonProps } from './SelectButton.js'
export { SelectButtonOption } from './SelectButtonOption.js'
export type { SelectButtonOptionProps, SelectButtonOptionState, SelectButtonTheme } from './SelectButtonOption.js'
export { selectButtonContract } from './select-button.contract.js'
export { demos as selectButtonDemos } from './select-button.demos.js'
