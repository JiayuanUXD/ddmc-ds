// 语法高亮用到的 Shiki 模块（跟进计划 F5；F5 评审 Minor 2）：只在按需 chunk src/code/highlighter.ts 里引入，开发服务器启动时的依赖扫描与
// 浏览器测试都看不到，要预先声明给 optimizeDeps.include——不然第一次渲染代码时 Vite 才发现要预打包：开发服务器整页刷新，测试里页面上出现
// 两份 React（按需页面报「Cannot read properties of null (reading 'useContext')」，F5 实测）。vite.config.ts（开发服务器）与 vitest.config.ts
// （浏览器测试）共用这一份；optimizeDeps 只作用于开发服务器，不影响 vite build 的产物与首屏。test/test-env-parity.test.ts 守着它与
// highlighter.ts 的 import 一致。
export const SHIKI_OPTIMIZE_DEPS = [
  'shiki/core',
  'shiki/engine/javascript',
  'shiki/langs/tsx.mjs',
  'shiki/langs/json.mjs',
  'shiki/langs/shellscript.mjs',
]
