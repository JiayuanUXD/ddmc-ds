// 参数表：直接读契约的 JSON Schema（zod `.meta({ label, description })` 生成，见
// packages/ui/src/contract/define-contract.ts）——每个属性的 label/description/type/enum 都是
// JSON Schema 属性节点上的同级字段，不需要另外解析 zod 定义。
import type { ContractCallback, ContractEvent } from '@ddmc-ds/ui/contracts'

const ENUM_PREVIEW_LIMIT = 8

export interface JsonSchemaProperty {
  label?: string
  description?: string
  type?: string
  enum?: unknown[]
}

export interface PropsTableSchema {
  properties?: Record<string, JsonSchemaProperty>
  required?: string[]
}

function describeType(prop: JsonSchemaProperty): string {
  if (prop.enum && prop.enum.length > 0) {
    const shown = prop.enum.slice(0, ENUM_PREVIEW_LIMIT).map(String)
    const rest = prop.enum.length - shown.length
    return rest > 0 ? `${shown.join(' / ')} 等共 ${prop.enum.length} 个取值` : shown.join(' / ')
  }
  return prop.type ?? '—'
}

export function PropsTable({ schema }: { schema: PropsTableSchema }) {
  const properties = schema.properties ?? {}
  const required = new Set(schema.required ?? [])
  const entries = Object.entries(properties)

  if (entries.length === 0) {
    return <p className="type-standard-14 text-secondary">该组件没有参数。</p>
  }

  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-default text-left">
          <th className="py-8 pr-16 type-standard-12 text-tertiary">参数名</th>
          <th className="py-8 pr-16 type-standard-12 text-tertiary">中文名</th>
          <th className="py-8 pr-16 type-standard-12 text-tertiary">类型</th>
          <th className="py-8 pr-16 type-standard-12 text-tertiary">必填</th>
          <th className="py-8 type-standard-12 text-tertiary">说明</th>
        </tr>
      </thead>
      <tbody>
        {entries.map(([key, prop]) => (
          <tr key={key} className="border-b border-subtle align-top">
            <td className="py-8 pr-16 type-standard-12 text-primary">{key}</td>
            <td className="py-8 pr-16 type-standard-12 text-primary">{prop.label ?? '—'}</td>
            <td className="py-8 pr-16 type-standard-12 text-secondary">{describeType(prop)}</td>
            <td className="py-8 pr-16 type-standard-12 text-secondary">{required.has(key) ? '是' : '否'}</td>
            <td className="py-8 type-standard-12 text-secondary">{prop.description ?? ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// 回调/事件表（阶段 3 任务 2 需求 3）：ContractCallback、ContractEvent 结构相同（name/label/
// description/payload），两栏「回调」「事件」共用这一个组件，只是数据源不同（contract.callbacks/
// contract.events）。是否渲染这张表（还是整块隐藏）由调用方（ComponentPage）决定——与「变体」一节
// 现有的隐藏方式一致（`contract.variants && contract.variants.length > 0 && (...)`），这里不用再判断
// 一遍 items 是否为空、也不需要一条"没有回调"的占位文案（任务简报："隐藏空的表格块，而不是渲染一个
// 空表格"——参数表 0 个参数时展示"该组件没有参数"是既有行为，不在这条规则调整范围内）。
function payloadFieldsOf(item: ContractCallback | ContractEvent): string {
  if (!item.payload) return '—'
  const fields = Object.keys(item.payload.shape)
  return fields.length > 0 ? fields.join('、') : '—'
}

export function EventLikeTable({ items }: { items: readonly (ContractCallback | ContractEvent)[] }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="border-b border-default text-left">
          <th className="py-8 pr-16 type-standard-12 text-tertiary">英文名</th>
          <th className="py-8 pr-16 type-standard-12 text-tertiary">中文名</th>
          <th className="py-8 pr-16 type-standard-12 text-tertiary">载荷字段</th>
          <th className="py-8 type-standard-12 text-tertiary">说明</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.name} className="border-b border-subtle align-top">
            <td className="py-8 pr-16 type-standard-12 text-primary">{item.name}</td>
            <td className="py-8 pr-16 type-standard-12 text-primary">{item.label}</td>
            <td className="py-8 pr-16 type-standard-12 text-secondary">{payloadFieldsOf(item)}</td>
            <td className="py-8 type-standard-12 text-secondary">{item.description ?? ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
