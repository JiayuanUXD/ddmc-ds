/** Lossless shared JSON Schema subtrees. Repeated object schemas are emitted once;
 * references retain every property, enum, required field and description. */
export function poolSchemas(schemas: Record<string, unknown>): { schemas: Record<string, unknown>; definitions: Record<string, unknown> } {
  const counts = new Map<string, number>()
  const visit = (node: unknown): void => {
    if (!node || typeof node !== 'object') return
    if (!Array.isArray(node)) {
      const key = JSON.stringify(node)
      if (key.length > 70) counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    for (const value of Object.values(node)) visit(value)
  }
  Object.values(schemas).forEach(visit)
  const ids = new Map([...counts].filter(([, count]) => count > 1).map(([key], index) => [key, `S${index}`]))
  const definitions: Record<string, unknown> = {}
  const encode = (node: unknown, root = false): unknown => {
    if (Array.isArray(node)) return node.map(value => encode(value))
    if (!node || typeof node !== 'object') return node
    const key = JSON.stringify(node)
    const id = ids.get(key)
    if (!root && id) {
      if (!(id in definitions)) definitions[id] = encode(node, true)
      return { $ref: `#/$defs/${id}` }
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, encode(v)]))
  }
  return { schemas: Object.fromEntries(Object.entries(schemas).map(([name, schema]) => [name, encode(schema)])), definitions }
}

/** Prompt transport only: reversible key abbreviations, never change contract schemas. */
export const SCHEMA_KEY_CODES = { type: '~t', properties: '~p', description: '~d', label: '~l', required: '~r', items: '~i', enum: '~e', default: '~v', anyOf: '~a', additionalProperties: '~x' } as const
export const SCHEMA_BOUND_CODES = { minimum: '~min', maximum: '~max', minItems: '~mi', maxItems: '~ma' } as const
export const SCHEMA_TYPE_CODES = {string: 's', object: 'o', array: 'a', number: 'n', integer: 'i', boolean: 'b', null: 'z'} as const
export function encodeSchemaKeys(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(encodeSchemaKeys)
  if (!node || typeof node !== 'object') return node
  // Escape user-defined keys beginning with '~', so abbreviations cannot collide.
  return Object.fromEntries(Object.entries(node).map(([key, value]) => [key.startsWith('~') ? `~${key}` : SCHEMA_KEY_CODES[key as keyof typeof SCHEMA_KEY_CODES] ?? SCHEMA_BOUND_CODES[key as keyof typeof SCHEMA_BOUND_CODES] ?? key, (key === 'minimum' || key === 'maximum') && value === Number.MAX_SAFE_INTEGER ? '+safe' : (key === 'minimum' || key === 'maximum') && value === Number.MIN_SAFE_INTEGER ? '-safe' : key === 'type' && typeof value === 'string' ? SCHEMA_TYPE_CODES[value as keyof typeof SCHEMA_TYPE_CODES] ?? value : encodeSchemaKeys(value)]))
}
