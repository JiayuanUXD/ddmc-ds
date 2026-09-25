// 楼层/骨架注册表的两种形状（裁决 1、2）：`ContractRegistry` 只含契约（不含 render），
// `validatePage` 只需要这些就能校验，不需要真正能渲染——这样校验器（连同它所在的 node 安全核心入口）
// 才能在纯 node/tsx 环境运行，不必经过 Vite、不必拉起 antd-mobile。`Registry` 是 `PageView` 用的
// 完整形态（含 render），结构上是 `ContractRegistry` 的子类型（`Block`/`Template` 都在
// `BlockContract`/`TemplateContract` 基础上多了 render），因此把 `Registry` 传给期望
// `ContractRegistry` 的地方（比如先 validatePage 再 PageView）总是类型安全的。
//
// 只从 `@ddmc-ds/blocks/contracts` 导入类型（`import type`，编译后不留任何运行时 import）：
// 这是本包节点安全核心入口（`src/core.ts`）唯一允许接触 `@ddmc-ds/blocks` 的方式（阶段方案 P1-R5）。
import type { Block, BlockContract, Template, TemplateContract } from '@ddmc-ds/blocks/contracts'
import type { ZodRawShape } from 'zod'

export interface ContractRegistry {
  blocks: Record<string, BlockContract<any>>
  templates: Record<string, TemplateContract<any>>
}

export interface Registry {
  blocks: Record<string, Block<any>>
  templates: Record<string, Template<any>>
}

/**
 * 把具体 props 形状的楼层/骨架收窄成 `Block<any>`/`Template<any>`，供拼装 `Registry` 时使用。
 *
 * 背景：`Block<S>`/`Template<S>` 的 `render` 是函数类型的属性（不是方法简写），TypeScript 在
 * strictFunctionTypes 下对属性函数按参数逆变检查——直接把 `{ ProductGallery: Block<...>,
 * ProductSummary: Block<...> }` 这样一堆具体形状各不相同的楼层塞进 `Record<string, Block<any>>`，
 * 会在每一项上报"render 参数类型不兼容"（`any` 经 `ZodObject<S>` 传播后被具体化成
 * `Record<string, unknown>`，不再是可以吞掉一切的 `any`）。逐个用这两个函数转换即可（直接对整个
 * record 做一次性 `as Record<string, Block<any>>` 转换不生效，必须每项分别转换——已用
 * packages/page 的 typecheck 验证过这个具体写法）。
 *
 * 运行时是纯粹的恒等函数，只抹掉 TS 的静态认知：`PageView` 调用 `block.render` 前总是先用这个楼层
 * 自己的 `props` 契约解析/校验过参数（见 PageView.tsx），不会真的把不匹配的 props 传给它，
 * 抹掉的类型信息不会在运行时造成错误的参数传递。
 */
export function toAnyBlock<S extends ZodRawShape>(block: Block<S>): Block<any> {
  return block as Block<any>
}

export function toAnyTemplate<S extends ZodRawShape>(template: Template<S>): Template<any> {
  return template as Template<any>
}
