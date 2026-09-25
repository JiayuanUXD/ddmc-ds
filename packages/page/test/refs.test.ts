import { describe, expect, it } from 'vitest'
import { isPlainObject, refOf, RefResolutionError, resolveRefs } from '../src/refs.js'
import type { ContentSource } from '../src/refs.js'

const content: ContentSource = {
  mocks: {
    product: {
      name: '有机白萝卜',
      gallery: { images: ['a.jpg', 'b.jpg', 'c.jpg'] },
      nested: { deep: { value: 42 } },
    },
  },
  assetUrl: (path) => (path === 'radish.png' ? '/assets/radish.png' : undefined),
}

describe('refOf：识别四种引用', () => {
  it.each([
    [{ $mock: 'product.name' }, { kind: '$mock', key: 'product.name' }],
    [{ $asset: 'radish.png' }, { kind: '$asset', key: 'radish.png' }],
    [{ $var: 'count' }, { kind: '$var', key: 'count' }],
    [{ $event: 'delta' }, { kind: '$event', key: 'delta' }],
  ] as const)('识别 %j', (value, expected) => {
    expect(refOf(value)).toEqual(expected)
  })

  it('不是引用：多个键的对象', () => {
    expect(refOf({ $mock: 'a', extra: 1 })).toBeNull()
  })

  it('不是引用：普通对象', () => {
    expect(refOf({ foo: 'bar' })).toBeNull()
  })

  it('不是引用：数组、字符串、数字、null', () => {
    expect(refOf([1, 2])).toBeNull()
    expect(refOf('str')).toBeNull()
    expect(refOf(1)).toBeNull()
    expect(refOf(null)).toBeNull()
  })

  it('不是引用：值不是字符串', () => {
    expect(refOf({ $var: 1 })).toBeNull()
  })
})

describe('isPlainObject', () => {
  it('对象为 true，数组/null/原始值为 false', () => {
    expect(isPlainObject({})).toBe(true)
    expect(isPlainObject([])).toBe(false)
    expect(isPlainObject(null)).toBe(false)
    expect(isPlainObject('x')).toBe(false)
  })
})

describe('resolveRefs：$mock', () => {
  it('第一段是文件名，其余逐级键（嵌套路径）', () => {
    expect(resolveRefs({ $mock: 'product.name' }, { content, vars: {} })).toBe('有机白萝卜')
    expect(resolveRefs({ $mock: 'product.nested.deep.value' }, { content, vars: {} })).toBe(42)
  })

  it('数组下标写成数字段', () => {
    expect(resolveRefs({ $mock: 'product.gallery.images.1' }, { content, vars: {} })).toBe('b.jpg')
  })

  it('文件不存在时抛 RefResolutionError(E_MOCK_MISSING)', () => {
    try {
      resolveRefs({ $mock: 'missing.a' }, { content, vars: {} })
      expect.unreachable('应该抛出')
    } catch (e) {
      expect(e).toBeInstanceOf(RefResolutionError)
      expect((e as RefResolutionError).code).toBe('E_MOCK_MISSING')
    }
  })

  it('路径不存在时抛 RefResolutionError(E_MOCK_MISSING)', () => {
    expect(() => resolveRefs({ $mock: 'product.doesNotExist' }, { content, vars: {} })).toThrow(RefResolutionError)
  })
})

describe('resolveRefs：$asset', () => {
  it('通过 content.assetUrl 解析', () => {
    expect(resolveRefs({ $asset: 'radish.png' }, { content, vars: {} })).toBe('/assets/radish.png')
  })

  it('找不到时抛 RefResolutionError(E_ASSET_MISSING)', () => {
    expect(() => resolveRefs({ $asset: 'missing.png' }, { content, vars: {} })).toThrow(RefResolutionError)
    try {
      resolveRefs({ $asset: 'missing.png' }, { content, vars: {} })
    } catch (e) {
      expect((e as RefResolutionError).code).toBe('E_ASSET_MISSING')
    }
  })
})

describe('resolveRefs：$var', () => {
  it('取当前页面变量', () => {
    expect(resolveRefs({ $var: 'count' }, { content, vars: { count: 3 } })).toBe(3)
  })

  it('vars 变化后重新解析得到新值（纯函数，不缓存）', () => {
    const ref = { $var: 'count' }
    expect(resolveRefs(ref, { content, vars: { count: 1 } })).toBe(1)
    expect(resolveRefs(ref, { content, vars: { count: 2 } })).toBe(2)
  })

  it('未声明的变量抛 RefResolutionError(E_VAR_UNKNOWN)', () => {
    try {
      resolveRefs({ $var: 'unknown' }, { content, vars: {} })
      expect.unreachable('应该抛出')
    } catch (e) {
      expect(e).toBeInstanceOf(RefResolutionError)
      expect((e as RefResolutionError).code).toBe('E_VAR_UNKNOWN')
    }
  })
})

describe('resolveRefs：$event', () => {
  it('提供 event 时从载荷取值', () => {
    expect(resolveRefs({ $event: 'delta' }, { content, vars: {}, event: { delta: 5 } })).toBe(5)
  })

  it('没有提供 event 时原样保留（跳过解析，裁决 3）', () => {
    const ref = { $event: 'delta' }
    expect(resolveRefs(ref, { content, vars: {} })).toEqual(ref)
  })
})

describe('resolveRefs：嵌套结构', () => {
  it('数组、对象任意深度嵌套的引用都会被解析，非引用值原样保留', () => {
    const value = {
      title: '固定文案',
      list: [{ $var: 'a' }, { $mock: 'product.gallery.images.0' }, 3],
      nested: { deep: { image: { $asset: 'radish.png' } } },
    }
    expect(resolveRefs(value, { content, vars: { a: 'A' } })).toEqual({
      title: '固定文案',
      list: ['A', 'a.jpg', 3],
      nested: { deep: { image: '/assets/radish.png' } },
    })
  })
})
