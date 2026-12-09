import { describe, expect, it } from 'vitest'
import { poolSchemas } from '../src/ai/schema-pool.js'

function expand(node: unknown, defs: Record<string, unknown>): unknown {
  if (Array.isArray(node)) return node.map(value => expand(value, defs))
  if (!node || typeof node !== 'object') return node
  const obj = node as Record<string, unknown>
  if (typeof obj.$ref === 'string' && obj.$ref.startsWith('#/$defs/')) {
    const id = obj.$ref.slice('#/$defs/'.length)
    if (id in defs) return expand(defs[id], defs)
  }
  return Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, expand(value, defs)]))
}

describe('提示词参数结构无损去重', () => {
  it('跨楼层重复的嵌套对象只登记一次，展开后与输入逐字一致，不丢必填、枚举、说明', () => {
    const item = { type: 'object', properties: { id: { type: 'string', description: '业务商品标识，禁止与其他商品重复' }, state: { type: 'string', enum: ['available', 'unavailable'], description: '库存状态' } }, required: ['id', 'state'] }
    const source = { A: { type: 'array', items: item }, B: { type: 'object', properties: { item } } }
    const before = JSON.stringify(source)
    const pooled = poolSchemas(source)
    expect(new Set(Object.values(pooled.definitions).map(x=>JSON.stringify(x))).size).toBe(Object.keys(pooled.definitions).length)
    expect(expand(pooled.schemas, pooled.definitions)).toEqual(source)
    expect(JSON.stringify(source)).toBe(before)
    expect(JSON.stringify(pooled).length).toBeLessThan(before.length)
  })
  it('不共享只有文案或必填项不同的对象；空表也不产生引用', () => {
    const source = { A: { type: 'string', enum: ['a'] }, B: { type: 'string', enum: ['b'] } }
    expect(poolSchemas(source)).toEqual({ schemas: source, definitions: {} })
    expect(poolSchemas({})).toEqual({ schemas: {}, definitions: {} })
  })
})

import { encodeSchemaKeys, SCHEMA_KEY_CODES, SCHEMA_TYPE_CODES, SCHEMA_BOUND_CODES } from '../src/ai/schema-pool.js'
import { blockContracts } from '@ddmc-ds/blocks/contracts'
function decode(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(decode)
  if (!node || typeof node !== 'object') return node
  const keys = Object.fromEntries(Object.entries({...SCHEMA_KEY_CODES,...SCHEMA_BOUND_CODES}).map(([k,v])=>[v,k]))
  const types = Object.fromEntries(Object.entries(SCHEMA_TYPE_CODES).map(([k,v])=>[v,k]))
  return Object.fromEntries(Object.entries(node).map(([key,value])=>{
    const original=key.startsWith('~~')?key.slice(1):keys[key]??key
    return [original,original==='type'&&typeof value==='string'?types[value]??value:(original==='minimum'||original==='maximum')&&value==='+safe'?Number.MAX_SAFE_INTEGER:(original==='minimum'||original==='maximum')&&value==='-safe'?Number.MIN_SAFE_INTEGER:decode(value)]
  }))
}
it('真实楼层的全部参数：编码、解码和引用展开后完全一致，包括嵌套与业务字段名',()=>{
 const schemas=Object.fromEntries(Object.values(blockContracts).map(c=>[c.name,c.jsonSchema]))
 const pooled=poolSchemas(schemas)
 expect(expand(decode(encodeSchemaKeys(pooled.schemas)),decode(encodeSchemaKeys(pooled.definitions)) as Record<string,unknown>)).toEqual(schemas)
 expect(decode(encodeSchemaKeys({'~t':'literal',type:'string',properties:{type:{type:'boolean'}}}))).toEqual({'~t':'literal',type:'string',properties:{type:{type:'boolean'}}})
})
