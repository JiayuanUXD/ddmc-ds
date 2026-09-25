// 节点安全核心入口（`@ddmc-ds/page/core`，裁决 1 / 阶段方案 P1-R5）：任务 9 的 `check-pages`/
// `manifest` 脚本用纯 node/tsx（没有 Vite）跑，不能碰 `@ddmc-ds/ui`/`@ddmc-ds/blocks` 主入口、
// antd-mobile 或任何 CSS。这里只重新导出 schema/refs/state/validate/registry 五个模块——它们分别
// 只导入 zod（经 `zod-zh.ts`）、`@ddmc-ds/blocks/contracts` 的类型与彼此，没有一处会触碰上述禁区。
//
// 动作的*执行*（`actions.ts`，会调用 `showToast`）刻意不在这里导出：那需要 `@ddmc-ds/ui` 主入口。
// `PageView`（会用到 `DeviceProvider`/`actions.ts`）同样不在这里，只在主入口 `src/index.ts` 导出。
//
// 任务 9 之后会在这里追加 `loadContent(root)`（纯 node fs 读取 content/ 目录），这个入口就是为它
// 留的位置。
export * from './schema.js'
export * from './refs.js'
export * from './state.js'
export * from './validate.js'
export * from './registry.js'
