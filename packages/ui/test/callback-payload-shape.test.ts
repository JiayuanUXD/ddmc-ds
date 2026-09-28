// 运行时目录检查（阶段 3 修复轮 Track A，CONVENTIONS.md §1）：遍历本包 node 安全入口
// （`@ddmc-ds/ui/contracts`）导出的全部契约，断言每一个声明了 payload 的回调，其 payload 都是
// 一个 zod 对象 schema（`ZodObject`），不是元组/数组/其它"按位置取值"的 schema——对象 schema 的
// 字段靠名字取值（`payload.value`），元组/数组靠下标取值（`payload[0]`），后者正是"位置参数"在
// 类型系统里的对应形态。`ContractCallback.payload` 的 TS 类型已经声明成 `ZodObject<ZodRawShape>
// | undefined`，正常写法不可能声明出别的 schema；这里补一层运行时保险，防止将来有人用 `as any`/
// `as unknown as ZodObject<...>` 之类的类型断言绕过编译器悄悄塞进一个非对象 schema（比如
// `z.tuple([...])` 冒充 payload），也防止 `payload` 被声明成一个没有任何字段的空对象——那种情况下
// "没有 payload"（不声明这个字段）才是准确的表达，不应该用一个空对象 schema 代替。
//
// 与 test/callback-signatures.types.ts 的类型层检查是互补关系：类型层检查逐个组件核对"契约声明的
// payload 是否等于组件实现真实接收的参数类型"（能抓到 12 个回调那种"契约与实现各说各话"的问题）；
// 这里的运行时检查不关心任何组件实现，只核对"契约自己声明的 payload，形状上是不是一个合法的、
// 按名字取值的对象"——这是一条独立于任何具体实现、面向全部契约（含以后新增的）的目录级不变量。
import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import { contracts } from '../src/contracts.js'

// 先收集全部 (契约, 回调) 对，再逐个生成 it()：避免"这次改动后本包恰好零个回调声明 payload"时
// describe 块一个用例都不生成——Vitest 把"suite 里零个 it()"当成错误（"No test found in suite"）。
const withPayload = contracts.flatMap((contract) => (contract.callbacks ?? []).filter((cb) => cb.payload !== undefined).map((cb) => ({ contract, cb })))

describe('回调目录：payload（若声明）必须是对象 schema，不是位置参数（CONVENTIONS.md §1）', () => {
  if (withPayload.length === 0) {
    it('本包当前没有声明 payload 的回调', () => {
      expect(withPayload).toEqual([])
    })
  }
  for (const { contract, cb: callback } of withPayload) {
    it(`${contract.name}.${callback.name} 的 payload 是 z.object(...)，且至少有一个字段`, () => {
      expect(callback.payload, `${contract.name}.${callback.name} 的 payload 不是 ZodObject 实例——按名字取值的对象才不是位置参数`).toBeInstanceOf(
        z.ZodObject,
      )
      const keys = Object.keys((callback.payload as z.ZodObject<z.ZodRawShape>).shape)
      expect(keys.length, `${contract.name}.${callback.name} 的 payload 是空对象；没有字段就不该声明 payload，应省略这个字段表示"无参数"`).toBeGreaterThan(0)
    })
  }
})
