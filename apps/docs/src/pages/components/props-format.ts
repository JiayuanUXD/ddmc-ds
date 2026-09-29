// 参数表的格式化（方案 §5.2「API 参考」），参数表与「复制为 Markdown」共用。
// 数据直接来自契约的 JSON Schema（zod .meta({ label, description }) 与 .default() 生成的同级字段）。
const ENUM_PREVIEW_LIMIT = 8

export interface JsonSchemaProperty {
  label?: string
  description?: string
  type?: string
  enum?: unknown[]
  default?: unknown
}

export interface PropsTableSchema {
  properties?: Record<string, JsonSchemaProperty>
  required?: string[]
}

export function describeType(prop: JsonSchemaProperty): string {
  if (prop.enum && prop.enum.length > 0) {
    const shown = prop.enum.slice(0, ENUM_PREVIEW_LIMIT).map(String)
    const rest = prop.enum.length - shown.length
    return rest > 0 ? `${shown.join(' / ')} 等共 ${prop.enum.length} 个取值` : shown.join(' / ')
  }
  return prop.type ?? '—'
}

export function defaultText(prop: JsonSchemaProperty): string {
  return prop.default === undefined ? '—' : JSON.stringify(prop.default)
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
