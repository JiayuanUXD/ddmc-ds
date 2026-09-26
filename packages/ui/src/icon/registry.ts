// 内部/仅文档站使用的深路径入口（阶段 3 任务 4 需求 5）：单独拆出这一个文件，只导出
// registerIconSvgs 一个函数，供 packages/ui/package.json 的 "./icon-registry" 子路径指向——
// 不并入 src/icon/index.ts（那是公开桶的一部分，会被 src/index.ts 的 `export * from
// './icon/index.js'` 带进 @ddmc-ds/ui 的公开入口）。完整的使用边界说明见 Icon.tsx 里
// registerIconSvgs 自己的注释与 rules.md「内部扩展点」一节。
export { registerIconSvgs } from './Icon.js'
