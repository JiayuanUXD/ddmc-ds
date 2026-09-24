import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { componentMarkers, defineContract } from '../src/contract/index.js'

function baseDef(props: z.ZodObject<z.ZodRawShape>) {
  return {
    name: 'Icon',
    label: '图标',
    layer: 'ui' as const,
    version: '1.0.0',
    status: 'stable' as const,
    summary: '统一图标组件，用于所有需要图标的场景',
    props,
  }
}

describe('defineContract', () => {
  it('合法契约生成 JSON Schema', () => {
    const props = z.object({
      name: z.string().meta({ label: '图标名' }),
      size: z.union([z.literal(12), z.literal(16), z.literal(24), z.literal(32)]).meta({ label: '尺寸' }),
    })
    const contract = defineContract(baseDef(props))

    expect(contract.name).toBe('Icon')
    expect(contract.jsonSchema).toBeTruthy()
    const schema = contract.jsonSchema as { type?: string; properties?: Record<string, unknown> }
    expect(schema.type).toBe('object')
    expect(schema.properties).toHaveProperty('name')
    expect(schema.properties).toHaveProperty('size')
  })

  it('不可表示为 JSON Schema 的字段（如 children）不报错，按 any 处理', () => {
    const props = z.object({
      children: z.custom<unknown>().meta({ label: '子节点' }),
    })
    expect(() => defineContract(baseDef(props))).not.toThrow()
  })

  it('组件名不是 PascalCase 时抛中文错误，写明组件名', () => {
    const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
    expect(() => defineContract({ ...baseDef(props), name: 'icon' })).toThrow(
      /icon.*PascalCase|PascalCase.*icon/,
    )
  })

  it('version 不是合法 semver 时抛中文错误，写明组件名与版本号', () => {
    const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
    expect(() => defineContract({ ...baseDef(props), version: 'v1' })).toThrow(/Icon/)
    expect(() => defineContract({ ...baseDef(props), version: 'v1' })).toThrow(/v1/)
    expect(() => defineContract({ ...baseDef(props), version: 'v1' })).toThrow(/semver/)
  })

  it('props 字段缺少中文名（.meta label）时抛中文错误，写明组件名与参数名', () => {
    const props = z.object({ size: z.number() })
    expect(() => defineContract(baseDef(props))).toThrow(/Icon/)
    expect(() => defineContract(baseDef(props))).toThrow(/size/)
    expect(() => defineContract(baseDef(props))).toThrow(/中文名/)
  })
})

describe('componentMarkers', () => {
  it('按接口 B 返回观测标记', () => {
    expect(componentMarkers({ name: 'Icon', version: '1.0.0' })).toEqual({
      'data-ddmc-component': 'Icon',
      'data-ddmc-version': '1.0.0',
    })
  })
})
