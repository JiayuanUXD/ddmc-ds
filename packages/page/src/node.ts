// node 专属入口（`@ddmc-ds/page/node`，裁决 1 fix round 1 #1）：只导出 `loadContent`（用到
// `node:fs`/`node:path`）。独立于 `@ddmc-ds/page/core`——`core` 现在是浏览器与 node 都安全的纯逻辑层
// （schema/refs/state/validate/registry），真正需要碰文件系统的只有 `loadContent`，让它跟 core
// 一起被主入口（`src/index.ts` → `core.ts`）连带导出，会导致每一个浏览器端 bundle（apps/export
// 的单文件导出、Task 11 文档站的开发服务器）都夹带 node:fs/node:path，被 Rolldown/Vite 打
// "externalized for browser compatibility" 的警告，不摇树的场景（`vite dev`）还会直接报错。
//
// `check-pages`/`manifest` 这类纯 tsx/node 脚本、`apps/export/scripts/page-plugin.ts` 这类导出期
// 构建脚本，需要 `loadContent` 时改从这个入口拿，不再从 `@ddmc-ds/page/core` 拿。
export * from './content-node.js'
