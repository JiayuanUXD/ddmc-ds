// 编译期断言（fix round 1 #3，根因修复的回归测试）：`@ddmc-ds/blocks` 主入口导出的
// `blocks`/`templates`（一堆具体 props 形状互不相同的楼层/骨架）必须能直接赋值给 `Registry`，
// 不需要任何逐项转换（`toAnyBlock`/`toAnyTemplate` 已删除）。
//
// 故意不真的 `import` `@ddmc-ds/blocks`（它的主入口经楼层 render 间接引入 antd-mobile，在纯
// node 环境的 "unit" project 里即便有 uiVitestPreset 兜底也没必要冒这个风险）：`typeof import(...)`
// 是纯类型层面的写法，tsc 只读取 `@ddmc-ds/blocks/src/index.ts` 的类型声明来计算类型，不执行任何
// JS 代码，也不会出现在编译产物里——真正的断言发生在 `pnpm typecheck`，不是这个文件的运行时。
import { describe, expect, it } from 'vitest'
import type { Registry } from '../src/registry.js'

type BlocksModule = typeof import('@ddmc-ds/blocks')

// 若不兼容，条件类型的 false 分支会把「实际算出来的类型」原样带出来，方便在报错里直接看到问题所在，
// 而不是一个笼统的「不能赋值给 never」。
type AssertBlocksAssignable = BlocksModule['blocks'] extends Registry['blocks'] ? true : ['blocks 与 Registry 不兼容', BlocksModule['blocks']]
type AssertTemplatesAssignable = BlocksModule['templates'] extends Registry['templates']
  ? true
  : ['templates 与 Registry 不兼容', BlocksModule['templates']]

const assertBlocksAssignable: AssertBlocksAssignable = true
const assertTemplatesAssignable: AssertTemplatesAssignable = true

describe('Registry 类型兼容性（编译期断言）', () => {
  it('@ddmc-ds/blocks 的 blocks/templates 不需要转换即可赋值给 Registry', () => {
    // 运行时什么都不做；真正的断言是上面两个 const 声明能否通过 `pnpm typecheck`——
    // 如果 Block/Template 的 render 哪天被改回属性箭头函数类型，这里会先在 typecheck 阶段报错。
    expect(assertBlocksAssignable).toBe(true)
    expect(assertTemplatesAssignable).toBe(true)
  })
})
