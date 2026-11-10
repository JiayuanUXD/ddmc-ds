// 楼层、骨架的 `<kebab>.contract.ts` 导出的是定义（`xxxDef`，没有 jsonSchema）；完整契约（`defineBlockContract` /
// `defineTemplateContract`）是 packages/blocks/src/contracts.ts 里再包一层才有的，按 source 只加载一份定义时拿不到。没有补的话，
// 34 个楼层与骨架页的参数表永远是「该组件没有参数」，「复制为 Markdown」也写成「没有参数。」。这里按 `defineContract` 里同一行
// （`z.toJSONSchema(def.props, { unrepresentable: 'any' })`）懒计算并缓存 jsonSchema；ui、biz 的契约已经有，原样返回。
//
// 浏览器端（data/component-loaders.ts）与 Node 端（scripts/llms-source.ts，生成 llms.txt）共用这一份：两边的参数表才一致，
// 组件页的「复制为 Markdown」与 llms.txt 里的组件说明才能逐字相同。纯函数，只依赖 zod。
import type { Contract } from '@ddmc-ds/ui/contracts'
import { toJSONSchema } from 'zod'
import type { ZodRawShape } from 'zod'

export function withJsonSchema(contract: Omit<Contract<ZodRawShape>, 'jsonSchema'> & { jsonSchema?: unknown }): Contract<ZodRawShape> {
  // 只看有没有这个属性，不读它的值：ui、biz 契约的 jsonSchema 是懒计算的访问器，读了就当场算一遍
  if ('jsonSchema' in contract) return contract as Contract<ZodRawShape>
  let cached: unknown
  let computed = false
  return {
    ...contract,
    get jsonSchema(): unknown {
      if (!computed) {
        cached = toJSONSchema(contract.props, { unrepresentable: 'any' })
        computed = true
      }
      return cached
    },
  }
}
