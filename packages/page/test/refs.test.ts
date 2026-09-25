import { describe, expect, it } from 'vitest'
import { isPlainObject, isSafeAssetPath, refOf, RefResolutionError, resolveRefs } from '../src/refs.js'
import type { ContentSource } from '../src/refs.js'

const content: ContentSource = {
  mocks: {
    product: {
      name: '有机白萝卜',
      gallery: { images: ['a.jpg', 'b.jpg', 'c.jpg'] },
      nested: { deep: { value: 42 } },
    },
    // final-fix D2 夹具：mock 数据内部嵌套 $asset/$mock 引用，参照 ddds「推荐.json」条目内部
    // 用 $asset 引用图片的写法。
    recommend: {
      item: { title: '推荐商品', cover: { $asset: 'radish.png' } },
      missingCover: { title: '坏图', cover: { $asset: 'does-not-exist.png' } },
    },
    aliasToProduct: { $mock: 'product.name' },
    cycleA: { $mock: 'cycleB' },
    cycleB: { $mock: 'cycleA' },
    selfCycle: { $mock: 'selfCycle' },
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

describe('resolveRefs：$mock 数据内部的引用会递归解析（final-fix D2，参照 ddds resolveStatic）', () => {
  it('mock 数据内部嵌套的 $asset 解析成 URL', () => {
    expect(resolveRefs({ $mock: 'recommend.item' }, { content, vars: {} })).toEqual({
      title: '推荐商品',
      cover: '/assets/radish.png',
    })
  })

  it('mock 数据内部嵌套的 $mock（mock 引用 mock）也会被展开', () => {
    expect(resolveRefs({ $mock: 'aliasToProduct' }, { content, vars: {} })).toBe('有机白萝卜')
  })

  it('mock 数据内部嵌套的 $asset 找不到资源时抛 RefResolutionError(E_ASSET_MISSING)，而不是原样返回一个未解析的引用对象', () => {
    try {
      resolveRefs({ $mock: 'recommend.missingCover' }, { content, vars: {} })
      expect.unreachable('应该抛出')
    } catch (e) {
      expect(e).toBeInstanceOf(RefResolutionError)
      expect((e as RefResolutionError).code).toBe('E_ASSET_MISSING')
    }
  })

  it('mock → mock 互相引用（A → B → A）报 RefResolutionError(E_MOCK_CYCLE)，不会栈溢出', () => {
    try {
      resolveRefs({ $mock: 'cycleA' }, { content, vars: {} })
      expect.unreachable('应该抛出')
    } catch (e) {
      expect(e).toBeInstanceOf(RefResolutionError)
      expect((e as RefResolutionError).code).toBe('E_MOCK_CYCLE')
    }
  })

  it('mock 直接引用自己也报 E_MOCK_CYCLE', () => {
    try {
      resolveRefs({ $mock: 'selfCycle' }, { content, vars: {} })
      expect.unreachable('应该抛出')
    } catch (e) {
      expect((e as RefResolutionError).code).toBe('E_MOCK_CYCLE')
    }
  })

  it('同一个 $mock 在不重叠的两个分支里各自出现一次不算循环（cycle 检测只沿着展开链，不是"曾经用过就不能再用"）', () => {
    expect(
      resolveRefs(
        { list: [{ $mock: 'aliasToProduct' }, { $mock: 'aliasToProduct' }] },
        { content, vars: {} },
      ),
    ).toEqual({ list: ['有机白萝卜', '有机白萝卜'] })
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

  it('路径穿越（绝对路径或 .. 段）抛 RefResolutionError(E_ASSET_PATH)，不调用 content.assetUrl（任务 9 fix round 1 #1）', () => {
    let called = false
    const guarded: ContentSource = {
      mocks: {},
      assetUrl: () => {
        called = true
        return '/assets/leaked'
      },
    }
    for (const unsafe of ['../../../../etc/passwd', '/etc/passwd', 'product/../../x']) {
      called = false
      try {
        resolveRefs({ $asset: unsafe }, { content: guarded, vars: {} })
        expect.unreachable(`${unsafe} 应该抛出`)
      } catch (e) {
        expect(e).toBeInstanceOf(RefResolutionError)
        expect((e as RefResolutionError).code).toBe('E_ASSET_PATH')
      }
      expect(called).toBe(false)
    }
  })
})

describe('isSafeAssetPath（任务 9 fix round 1 #1：$asset 路径穿越防护）', () => {
  it('普通相对路径是安全的', () => {
    expect(isSafeAssetPath('product/radish-main.jpg')).toBe(true)
    expect(isSafeAssetPath('a.png')).toBe(true)
  })

  it('绝对路径（POSIX 的 / 、反斜杠、Windows 盘符）不安全', () => {
    expect(isSafeAssetPath('/etc/passwd')).toBe(false)
    expect(isSafeAssetPath('\\etc\\passwd')).toBe(false)
    expect(isSafeAssetPath('C:\\Windows')).toBe(false)
  })

  it('包含 .. 段（任意位置）不安全', () => {
    expect(isSafeAssetPath('../package.json')).toBe(false)
    expect(isSafeAssetPath('product/../../x')).toBe(false)
    expect(isSafeAssetPath('a/b/..')).toBe(false)
  })

  it('空字符串不安全', () => {
    expect(isSafeAssetPath('')).toBe(false)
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
