import { describe, expect, it } from 'vitest'
import { collectContentRefs, isPlainObject, isSafeAssetPath, refOf, RefResolutionError, resolveRefs } from '../src/refs.js'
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

  it('点分路径逐级下钻，与校验器 E_EVENT_FIELD 检查的路径一致', () => {
    expect(resolveRefs({ $event: 'scope.min' }, { content, vars: {}, event: { scope: { min: 10 } } })).toBe(10)
    expect(resolveRefs({ $event: 'items.1' }, { content, vars: {}, event: { items: ['a', 'b'] } })).toBe('b')
  })

  it('空字符串引用整个载荷', () => {
    const event = { couponId: 'c1', scope: { min: 10 } }
    expect(resolveRefs({ $event: '' }, { content, vars: {}, event })).toEqual(event)
  })

  it('下钻途中遇到非对象或字段不存在时取 undefined，不抛错', () => {
    expect(resolveRefs({ $event: 'a.b' }, { content, vars: {}, event: { a: 1 } })).toBeUndefined()
    expect(resolveRefs({ $event: 'missing.b' }, { content, vars: {}, event: {} })).toBeUndefined()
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

// collectContentRefs（final-fix D2 需求 2）：apps/export 的导出插件此前只扫 config 本身的 $mock/
// $asset，加上"直接引用的 mock 文件"这一跳，跨文件的链（mockA 内部又 $mock 到 mockB）收不全。
// 直接复用 resolveRefs 的遍历方式（`lookupMock` 按完整 key 精确取值——命中某个 $mock key 只往它
// 实际指向的那个字段继续下钻，文件里其它没被任何 key 提到的字段不会被误收；`resolving` 同样精确到
// 完整 $mock key 的循环守卫），只是目的不同——resolveRefs 是要算出最终值，这里只是要静态收集
// "这一页最终会用到哪些 mock 文件、哪些资源路径"。文件名本身（mockFiles）仍然整份记下：JSON 是
// 整份模块一起导入的，没法只导入其中一个字段。
describe('collectContentRefs：静态收集页面配置里全部 $mock 文件与 $asset 路径（final-fix D2 需求 2）', () => {
  const mocks = {
    fixtureA: { images: { $mock: 'fixtureB.imageList' } },
    fixtureB: { imageList: [{ $asset: 'b.jpg' }], note: 'b 的数据' },
    direct: { cover: { $asset: 'direct.jpg' } },
    cycleA: { next: { $mock: 'cycleB.next' } },
    cycleB: { next: { $mock: 'cycleA.next' } },
  }

  it('page.json 里直接出现的 $mock/$asset 都会被收集（零跳链的基准用例）', () => {
    const config = { props: { cover: { $asset: 'hero.png' }, meta: { $mock: 'direct.cover' } } }
    const result = collectContentRefs(config, mocks)
    expect(result.mockFiles).toEqual(['direct'])
    // direct.cover 内部还有一个 $asset（direct.jpg），连同 page.json 直接写的 hero.png 一起收集
    expect(result.assets).toEqual(['direct.jpg', 'hero.png'])
  })

  it('跨文件链（page → $mock fileA → fileA 的值又 $mock fileB）：fileB 与它内部嵌套的 $asset 都收得到', () => {
    const config = { props: { images: { $mock: 'fixtureA.images' } } }
    const result = collectContentRefs(config, mocks)
    expect(result.mockFiles).toEqual(['fixtureA', 'fixtureB'])
    expect(result.assets).toEqual(['b.jpg'])
  })

  it('同一个 mock 文件被两个不重叠的分支各引用一次：只出现一次，不是循环', () => {
    const config = { a: { $mock: 'direct.cover' }, b: { $mock: 'direct.cover' } }
    const result = collectContentRefs(config, mocks)
    expect(result.mockFiles).toEqual(['direct'])
    expect(result.assets).toEqual(['direct.jpg'])
  })

  it('$mock 循环引用（A→B→A）不会死循环：很快返回，两个文件名都在结果里', () => {
    const config = { props: { $mock: 'cycleA.next' } }
    const start = Date.now()
    const result = collectContentRefs(config, mocks)
    expect(Date.now() - start).toBeLessThan(1000)
    expect(result.mockFiles).toEqual(['cycleA', 'cycleB'])
  })

  it('引用了不存在的 mock 文件：记下文件名，不抛异常（存在性校验是 validate.ts 的职责，这里只管收集）', () => {
    const config = { props: { $mock: 'missingFile.x' } }
    const result = collectContentRefs(config, mocks)
    expect(result.mockFiles).toEqual(['missingFile'])
    expect(result.assets).toEqual([])
  })

  it('$var/$event 引用不产出 mock 文件或资源', () => {
    const config = { a: { $var: 'count' }, b: { $event: 'delta' } }
    const result = collectContentRefs(config, mocks)
    expect(result).toEqual({ mockFiles: [], assets: [] })
  })

  it('结果按字典序排序，便于稳定断言/生成确定性的虚拟模块代码', () => {
    const config = { a: { $mock: 'fixtureB.imageList' }, b: { $mock: 'direct.cover' } }
    const result = collectContentRefs(config, mocks)
    expect(result.mockFiles).toEqual(['direct', 'fixtureB'])
  })

  it('只沿着"被引用到的那条路径"下钻，不会因为同一个文件里还有别的无关字段就把它们也收进来（与 resolveRefs 的可达性一致：lookupMock 按 key 精确取值，不是把整份文件都当成引用目标）', () => {
    const mocksWithExtra = {
      ...mocks,
      fixtureA: { images: { $mock: 'fixtureB.imageList' }, unrelated: { $asset: 'unrelated.png' } },
    }
    const config = { props: { images: { $mock: 'fixtureA.images' } } }
    const result = collectContentRefs(config, mocksWithExtra)
    // fixtureA 整个文件仍然要被收进 mockFiles（JSON 是整份导入的，没法只导入一个子字段）
    expect(result.mockFiles).toEqual(['fixtureA', 'fixtureB'])
    // 但 "unrelated" 字段没有被任何 $mock key 引用到，它内部的 $asset 不应该出现在结果里
    expect(result.assets).toEqual(['b.jpg'])
    expect(result.assets).not.toContain('unrelated.png')
  })
})
