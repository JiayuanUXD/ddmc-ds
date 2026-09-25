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

  describe('变体 props 严格校验（final-fix E2）', () => {
    const props = z.object({
      size: z.union([z.literal(12), z.literal(16), z.literal(24), z.literal(32)]).meta({ label: '尺寸' }),
      label: z.string().optional().meta({ label: '文案' }),
    })

    it('变体 props 缺少必填字段时抛中文错误，写明组件名与变体名', () => {
      expect(() =>
        defineContract({ ...baseDef(props), variants: [{ name: 'no-size', label: '缺尺寸', props: { label: '文案' } }] }),
      ).toThrow(/Icon/)
      expect(() =>
        defineContract({ ...baseDef(props), variants: [{ name: 'no-size', label: '缺尺寸', props: { label: '文案' } }] }),
      ).toThrow(/no-size/)
      expect(() =>
        defineContract({ ...baseDef(props), variants: [{ name: 'no-size', label: '缺尺寸', props: { label: '文案' } }] }),
      ).toThrow(/变体/)
    })

    it('变体 props 出现契约里没有的字段（多打的参数名）时，严格模式拒绝，抛中文错误写明组件名与变体名', () => {
      expect(() =>
        defineContract({
          ...baseDef(props),
          // sizee 是打错的字段名：非严格模式下 zod 默认会静默丢弃，掩盖 AI/作者的拼写错误
          variants: [{ name: 'typo', label: '打错字段名', props: { size: 12, sizee: 12 } }],
        }),
      ).toThrow(/Icon/)
      expect(() =>
        defineContract({
          ...baseDef(props),
          variants: [{ name: 'typo', label: '打错字段名', props: { size: 12, sizee: 12 } }],
        }),
      ).toThrow(/typo/)
    })

    it('变体 props 字段类型不对（枚举取值不在允许范围内）时抛中文错误', () => {
      expect(() =>
        defineContract({ ...baseDef(props), variants: [{ name: 'bad-size', label: '尺寸不对', props: { size: 13 } }] }),
      ).toThrow(/bad-size/)
    })

    it('变体 props 合法时不抛错（多个变体都要各自校验，不是校验完第一个就跳过其余）', () => {
      expect(() =>
        defineContract({
          ...baseDef(props),
          variants: [
            { name: 'a', label: 'A', props: { size: 12 } },
            { name: 'b', label: 'B', props: { size: 16, label: '文案' } },
          ],
        }),
      ).not.toThrow()
    })

    it('没有 variants 字段时不校验（可选字段，阶段 1 允许契约暂不定义变体）', () => {
      expect(() => defineContract(baseDef(props))).not.toThrow()
    })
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
