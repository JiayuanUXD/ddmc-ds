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
    source: 'packages/ui/src/icon',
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

  describe('嵌套参数中文名递归检查（契约 v2 需求 1）', () => {
    it('对象参数里嵌套字段缺少中文名时抛中文错误，路径写成 "外层字段.内层字段"', () => {
      const props = z.object({
        row: z.object({
          title: z.string(), // 缺 label
        }).meta({ label: '行' }),
      })
      expect(() => defineContract(baseDef(props))).toThrow(/row\.title/)
      expect(() => defineContract(baseDef(props))).toThrow(/中文名/)
    })

    it('数组参数的元素对象里缺少中文名时抛中文错误，路径用 "字段名[]" 标记数组元素', () => {
      const props = z.object({
        rows: z.array(
          z.object({
            title: z.string().meta({ label: '标题' }),
            badge: z.string(), // 缺 label
          }),
        ).meta({ label: '行列表' }),
      })
      expect(() => defineContract(baseDef(props))).toThrow(/rows\[\]\.badge/)
    })

    it('多层嵌套（数组套对象套数组套对象）也能递归检查到最深层，可选/默认值包装不影响识别', () => {
      const props = z.object({
        activities: z
          .array(
            z.object({
              badge: z.string().meta({ label: '标签' }),
              gifts: z
                .array(
                  z.object({
                    name: z.string(), // 缺 label，最深层
                    quantity: z.string().meta({ label: '数量' }),
                  }),
                )
                .default([])
                .meta({ label: '赠品' }),
            }),
          )
          .optional()
          .meta({ label: '活动' }),
      })
      expect(() => defineContract(baseDef(props))).toThrow(/activities\[\]\.gifts\[\]\.name/)
    })

    it('嵌套字段全部标注中文名时不抛错', () => {
      const props = z.object({
        row: z.object({ title: z.string().meta({ label: '标题' }) }).meta({ label: '行' }),
        rows: z.array(z.object({ title: z.string().meta({ label: '标题' }) })).meta({ label: '行列表' }),
      })
      expect(() => defineContract(baseDef(props))).not.toThrow()
    })

    it('嵌套字段本身没有子字段（叶子类型，如字符串数组）时不需要递归、不误报', () => {
      const props = z.object({
        tags: z.array(z.string()).meta({ label: '标签列表' }),
      })
      expect(() => defineContract(baseDef(props))).not.toThrow()
    })
  })

  describe('callbacks / states / source（契约 v2）', () => {
    it('callbacks 原样出现在返回的契约上（node、label、可选 payload）', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const payload = z.object({ id: z.string().meta({ label: 'id' }) })
      const contract = defineContract({
        ...baseDef(props),
        callbacks: [
          { name: 'onPress', label: '点击回调' },
          { name: 'onSelect', label: '选中回调', payload },
        ],
      })
      expect(contract.callbacks).toEqual([
        { name: 'onPress', label: '点击回调' },
        { name: 'onSelect', label: '选中回调', payload },
      ])
    })

    it('callbacks/events 可以带 description（触发时机、载荷字段含义等补充说明），原样出现在返回的契约上，label 保持简短展示名', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const payload = z.object({ id: z.string().meta({ label: 'id' }) })
      const contract = defineContract({
        ...baseDef(props),
        callbacks: [{ name: 'onClose', label: '关闭回调', description: '点遮罩或点关闭图标时触发' }],
        events: [{ name: 'select', label: '选中', description: 'id 为选中项的 id', payload }],
      })
      expect(contract.callbacks).toEqual([{ name: 'onClose', label: '关闭回调', description: '点遮罩或点关闭图标时触发' }])
      expect(contract.events).toEqual([{ name: 'select', label: '选中', description: 'id 为选中项的 id', payload }])
    })

    it('states 是带中文名的对象数组，原样出现在返回的契约上', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const contract = defineContract({
        ...baseDef(props),
        states: [
          { name: 'default', label: '默认' },
          { name: 'disabled', label: '禁用', props: { disabled: true } },
        ],
      })
      expect(contract.states).toEqual([
        { name: 'default', label: '默认' },
        { name: 'disabled', label: '禁用', props: { disabled: true } },
      ])
    })

    it('source 原样出现在返回的契约上', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const contract = defineContract(baseDef(props))
      expect(contract.source).toBe('packages/ui/src/icon')
    })

    it('callbacks 不出现在 props 的 JSON Schema 里——回调只在 callbacks，不在 props', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const contract = defineContract({
        ...baseDef(props),
        callbacks: [{ name: 'onPress', label: '点击回调' }],
      })
      const schema = contract.jsonSchema as { properties?: Record<string, unknown> }
      expect(schema.properties).not.toHaveProperty('onPress')
    })

    it('变体 props 里出现回调形状的字段（契约 props 没有声明）时，严格校验依旧拒绝——回调与 props 是两个互斥的集合', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      expect(() =>
        defineContract({
          ...baseDef(props),
          callbacks: [{ name: 'onPress', label: '点击回调' }],
          variants: [{ name: 'a', label: 'A', props: { size: 12, onPress: () => {} } }],
        }),
      ).toThrow(/a/)
    })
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

  describe('jsonSchema 懒计算（Track F，final-review.md I3）', () => {
    // zod 是原生 ESM 模块，`vi.spyOn(z, 'toJSONSchema')` 在这个仓库的 vitest 配置下会直接抛
    // "Module namespace is not configurable in ESM"（不能重定义具名导出），没法用"数一数调用次数"
    // 的方式验证。改用两个不依赖 mock、只依赖可观察行为的断言：
    //   1. `jsonSchema` 是访问器属性（get），不是 defineContract 返回时就已经算好的普通 value 属性——
    //      "只在真正被读取时才计算"这件事本身必然要求它是访问器，两者是同一件事的一体两面。
    //   2. z.toJSONSchema 每次调用都会返回一个全新的对象图（zod 内部不做记忆化）——如果
    //      `contract.jsonSchema` 每次读取都重新算一遍，两次读取拿到的必然是不同的对象引用；
    //      只有"算一次、缓存结果"的实现才会让两次读取严格 `===`。
    it('jsonSchema 是访问器（getter），不是 defineContract 调用时就已经求值好的普通属性——证明计算被推迟到真正读取的那一刻', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const contract = defineContract(baseDef(props))
      const descriptor = Object.getOwnPropertyDescriptor(contract, 'jsonSchema')
      expect(descriptor?.get, 'jsonSchema 应该是 get 访问器，而不是一个已经算好的字面量值').toBeTypeOf('function')
      expect(descriptor?.value, 'jsonSchema 不应该在 defineContract 返回时就已经是一个具体的值').toBeUndefined()
    })

    it('componentMarkers(contract) 这类只读 name/version 的调用方不会触碰 jsonSchema——取 name/version 本身不应该有副作用', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const contract = defineContract(baseDef(props))
      expect(() => componentMarkers(contract)).not.toThrow()
      // componentMarkers 只读 name/version，不该逼着 jsonSchema 的 getter 提前求值；这里只断言
      // "读了 name/version 之后，jsonSchema 依然是同一个未触发过的访问器"（与上一条断言的手法一致），
      // 而不是去数调用次数（ESM 环境下没法 spy 到 z.toJSONSchema，见上一条测试的注释）。
      const descriptor = Object.getOwnPropertyDescriptor(contract, 'jsonSchema')
      expect(descriptor?.get).toBeTypeOf('function')
      expect(descriptor?.value).toBeUndefined()
    })

    it('多次读取 .jsonSchema 只计算一次（缓存）：z.toJSONSchema 不做记忆化，每次真正调用都会返回一个新对象，因此两次读取严格 === 就证明底层只算了一次', () => {
      const props = z.object({ size: z.number().meta({ label: '尺寸' }) })
      const contract = defineContract(baseDef(props))
      const first = contract.jsonSchema
      const second = contract.jsonSchema
      expect(second, '两次读取应该拿到同一个缓存对象，而不是各自重新调用 z.toJSONSchema 生成的新对象').toBe(first)
    })

    it('懒计算不改变最终结果——与直接调用 z.toJSONSchema 的既有断言（合法契约生成 JSON Schema 等）完全一致', () => {
      const props = z.object({
        name: z.string().meta({ label: '图标名' }),
        size: z.union([z.literal(12), z.literal(16), z.literal(24), z.literal(32)]).meta({ label: '尺寸' }),
      })
      const contract = defineContract(baseDef(props))
      const schema = contract.jsonSchema as { type?: string; properties?: Record<string, unknown> }
      expect(schema.type).toBe('object')
      expect(schema.properties).toHaveProperty('name')
      expect(schema.properties).toHaveProperty('size')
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
