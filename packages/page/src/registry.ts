// 楼层/骨架注册表的两种形状（裁决 1、2）：`ContractRegistry` 只含契约（不含 render），
// `validatePage` 只需要这些就能校验，不需要真正能渲染——这样校验器（连同它所在的 node 安全核心入口）
// 才能在纯 node/tsx 环境运行，不必经过 Vite、不必拉起 antd-mobile。`Registry` 是 `PageView` 用的
// 完整形态（含 render），结构上是 `ContractRegistry` 的子类型（`Block`/`Template` 都在
// `BlockContract`/`TemplateContract` 基础上多了 render），因此把 `Registry` 传给期望
// `ContractRegistry` 的地方（比如先 validatePage 再 PageView）总是类型安全的。
//
// 只从 `@ddmc-ds/blocks/contracts` 导入类型（`import type`，编译后不留任何运行时 import）：
// 这是本包节点安全核心入口（`src/core.ts`）唯一允许接触 `@ddmc-ds/blocks` 的方式（阶段方案 P1-R5）。
//
// `Record<string, Block<any>>`/`Record<string, Template<any>>` 曾经在把一堆具体 props 形状不同的
// 楼层/骨架塞进去时报 TS 逆变错误，需要逐项 `as Block<any>` 转换（`toAnyBlock`/`toAnyTemplate`）。
// 根因是 `Block`/`Template` 的 `render` 当时用属性箭头函数类型声明；已在
// `packages/blocks/src/define.ts` 改成方法简写语法（双变检查）从根上解决，这两个转换函数不再需要，
// 已删除（阶段方案 fix round 1 #3）。`test/registry-assignability.test.ts` 有编译期断言验证
// `@ddmc-ds/blocks` 的 `{ blocks, templates }` 能直接赋值给 `Registry`，不需要任何转换。
import type { Block, BlockContract, Template, TemplateContract } from '@ddmc-ds/blocks/contracts'

export interface ContractRegistry {
  blocks: Record<string, BlockContract<any>>
  templates: Record<string, TemplateContract<any>>
}

export interface Registry {
  blocks: Record<string, Block<any>>
  templates: Record<string, Template<any>>
}
