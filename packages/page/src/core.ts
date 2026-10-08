// 浏览器 + node 都安全的核心入口（`@ddmc-ds/page/core`，裁决 1 / 阶段方案 P1-R5，fix round 1 #1
// 收紧）：这里只重新导出 schema/refs/state/validate/registry 五个纯逻辑模块（接手整修 B 加上同样纯逻辑的 bindings）——它们分别只导入
// zod（经 `zod-zh.ts`）、`@ddmc-ds/blocks/contracts` 的类型与彼此，不碰 `@ddmc-ds/ui`/
// `@ddmc-ds/blocks` 主入口、antd-mobile、任何 CSS，也不碰 `node:*`。任务 9 的 `check-pages`/
// `manifest` 这类纯 node/tsx 脚本用它；`apps/export`/Task 11 文档站这类会打进浏览器 bundle 的
// 场景也用它——正因为它对两边都安全，才不能像 fix round 1 之前那样连带 `content-node.ts`
// （用到 `node:fs`/`node:path`，只对 node 安全）一起导出，否则每个浏览器 bundle 都会夹带
// node:* 说明符（`test/no-node-imports.test.ts` 钉住这件事）。
//
// 动作的*执行*（`actions.ts`，会调用 `showToast`）刻意不在这里导出：那需要 `@ddmc-ds/ui` 主入口。
// `PageView`（会用到 `DeviceProvider`/`actions.ts`）同样不在这里，只在主入口 `src/index.ts` 导出。
//
// `loadContent(root)` 现在只从专属的 `@ddmc-ds/page/node` 入口（`src/node.ts`）导出。
export * from './schema.js'
export * from './refs.js'
export * from './state.js'
export * from './validate.js'
export * from './bindings.js'
export * from './registry.js'
