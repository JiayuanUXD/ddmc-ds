// 参数表：直接读契约的 JSON Schema（zod `.meta({ label, description })` 生成，见
// packages/ui/src/contract/define-contract.ts）——每个属性的 label/description/type/enum 都是
// JSON Schema 属性节点上的同级字段，不需要另外解析 zod 定义。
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
