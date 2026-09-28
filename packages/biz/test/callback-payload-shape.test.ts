// 运行时目录检查（阶段 3 修复轮 Track A，CONVENTIONS.md §1）：同
// packages/ui/test/callback-payload-shape.test.ts 的模式，覆盖本包 node 安全入口
// （`@ddmc-ds/biz/contracts`）导出的全部契约。见该文件顶部注释了解这条检查与类型层检查的分工。
import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import { contracts } from '../src/contracts.js'

// 先收集全部 (契约, 回调) 对：本包当前全部回调都没有声明 payload（AddToCartBar/CouponCard/MindBelt
// 4 个回调都是无参数的 press 类回调），如果直接在 for 循环体内调 it()，空结果会让 describe 块一个
// 用例都不生成——Vitest 把"suite 里零个 it()"当成错误（"No test found in suite"），不是"零个失败"。
// 用一个恒定存在的用例覆盖"当前没有需要检查的 payload"这个事实，以后一旦本包某个契约声明了 payload，
// 这里会自动多出对应的用例，不需要手动维护。
const withPayload = contracts.flatMap((contract) => (contract.callbacks ?? []).filter((cb) => cb.payload !== undefined).map((cb) => ({ contract, cb })))

describe('回调目录：payload（若声明）必须是对象 schema，不是位置参数（CONVENTIONS.md §1）', () => {
  if (withPayload.length === 0) {
    it('本包当前没有声明 payload 的回调（AddToCartBar/CouponCard/MindBelt 均为无参数回调）', () => {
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
