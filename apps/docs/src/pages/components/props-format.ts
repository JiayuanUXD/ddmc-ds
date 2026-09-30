// 参数表的格式化（方案 §5.2「API 参考」），参数表与「复制为 Markdown」共用。
// 数据直接来自契约的 JSON Schema（zod .meta({ label, description }) 与 .default() 生成的同级字段）。
const ENUM_PREVIEW_LIMIT = 8

export interface JsonSchemaProperty {
  label?: string
  description?: string
  /** JSON Schema 的 type 可以是数组（联合类型，如 z.union([z.number(), z.string()]) 是 ["number", "string"]） */
  type?: string | string[]
  enum?: unknown[]
  /** 固定值（z.literal） */
  const?: unknown
  /** 联合类型的另一种写法：每个成员各是一份 schema（如 Icon 的 size 是 12 | 16 | 24 | 32 四个固定值） */
  anyOf?: JsonSchemaProperty[]
  oneOf?: JsonSchemaProperty[]
  default?: unknown
}

export interface PropsTableSchema {
  properties?: Record<string, JsonSchemaProperty>
  required?: string[]
}

export interface DescribeTypeOptions {
  /** 枚举写全：「复制为 Markdown」用（给 AI 看，要知道每个合法取值，最终评审 C1）。页面上的参数表不传，超过 8 个取值时缩写 */
  full?: boolean
}

export function describeType(prop: JsonSchemaProperty, options: DescribeTypeOptions = {}): string {
  if (prop.enum && prop.enum.length > 0) {
    const shown = (options.full ? prop.enum : prop.enum.slice(0, ENUM_PREVIEW_LIMIT)).map(String)
    const rest = prop.enum.length - shown.length
    return rest > 0 ? `${shown.join(' / ')} 等共 ${prop.enum.length} 个取值` : shown.join(' / ')
  }
  if (Array.isArray(prop.type)) return prop.type.join(' | ')
  if (prop.type) return prop.type
  const members = prop.anyOf ?? prop.oneOf
  if (members && members.length > 0) {
    // 固定值直接写值；描述不出来的成员（React 节点这类）不占位；重复的合并
    const parts = new Set(members.map((member) => (member.const !== undefined ? String(member.const) : describeType(member, options))))
    parts.delete('—')
    return parts.size > 0 ? [...parts].join(' | ') : '—'
  }
  return '—'
}

export function defaultText(prop: JsonSchemaProperty): string {
  return prop.default === undefined ? '—' : JSON.stringify(prop.default)
}

/** 参数是否必填：在 JSON Schema 的 required 里、并且没有默认值。zod 的输出 schema 会把带 .default() 的字段也列进 required
 * （输出里一定有它），但调用方可以不传，不算必填（真实契约里 163 个 required 项有 72 个带默认值）。 */
export function isRequired(schema: PropsTableSchema, key: string): boolean {
  return (schema.required ?? []).includes(key) && schema.properties?.[key]?.default === undefined
}

/** 变体、状态的「参数」列里，字符串最多显示这么多个字符 */
export const PROPS_TEXT_STRING_LIMIT = 32

/** 变体、状态的参数（JSON）的展示文字：示例数据里过长的字符串（整段正文、data:image/svg+xml 图片地址，单条能有几 KB）
 * 只留开头几个字加「…」，键名和结构完整保留——原样展示会把表格撑爆。 */
export function describeProps(props: unknown): string {
  return JSON.stringify(props, (_key, value: unknown) => {
    if (typeof value !== 'string') return value
    const chars = Array.from(value)
    return chars.length > PROPS_TEXT_STRING_LIMIT ? `${chars.slice(0, PROPS_TEXT_STRING_LIMIT).join('')}…` : value
  })
}
