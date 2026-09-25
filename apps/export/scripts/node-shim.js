// 仅供本地预览用（vite.config.ts 的 resolve.alias）：@ddmc-ds/page 主入口按裁决 1 把节点安全核心
// （含只在 node 侧用得到的 content-node.ts，用到 node:fs/node:path）与 PageView 一起从
// src/index.ts 重新导出——查看器只用到 PageView，从不调用 loadContent，但按 ES module 的静态导出
// 规则，浏览器端的模块图仍然会"看到" content-node.ts 这条 import。生产导出（apps/export/scripts/
// export.ts 的 vite build）跑 Rollup 的完整摇树，这条从未被调用的死代码连同它的 node:fs/node:path
// 引用会被整个删掉，不受影响；但 `pnpm dev` 是不摇树的按需编译，Vite 对没有合适浏览器替代的 node
// 内置模块（如 node:fs）默认把整个模块换成一个"一碰就抛错"的占位对象，只是被 import 到、
// 从未被调用也会在开发环境直接把整个页面炸掉。
//
// 这里给 node:fs/node:path 起个空壳别名：只要「被 import 到」不报错即可，函数体本身不会被调用
// （否则说明查看器真的在浏览器里跑了 node 专用逻辑，那是另一个更严重的问题，不是这个垫片要掩盖的）。
// 不改 @ddmc-ds/page（阶段方案已完成的包，本任务范围是 apps/export），只在这里做一个不影响生产
// 导出产物（export.ts 用独立的、不含这条 alias 的 vite build 配置）的本地开发垫片。
const noop = () => undefined

export const existsSync = noop
export const readdirSync = noop
export const readFileSync = noop
export const statSync = noop
export const join = noop
export const resolve = noop
export const sep = '/'

export default { existsSync, readdirSync, readFileSync, statSync, join, resolve, sep }
