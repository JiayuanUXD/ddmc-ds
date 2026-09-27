// Task 8 裁决 2 + fix round 1 #2（ruling P3-R16）：Tag 自定义色调/渐变的取值必须是设计变量路径。
//
// fix round 1 之前，这里的 tokenPathSchema/resolveTokenVar 直接 import `@ddmc-ds/tokens/tokens-lite.json`
// 校验路径是否真的已登记、`$type` 是否匹配——但这个模块（`packages/ui/src/contract/token-ref.ts`）是
// 浏览器可执行的组件运行时的一部分（经 `contracts.ts`/`src/index.ts` 被打进 dist-html、文档站首屏），
// 审校发现清单里的设计变量路径字符串与校验提示文案原样出现在导出产物里：检查一个路径是否存在，是
// 写页面/组件代码时的「授权时校验」，运行时只需要「路径 → CSS 变量」这一步纯字符串计算。
//
// fix round 1 #2 把这两件事拆开：
// - ui 运行时的 tokenPathSchema 只做【语法】校验（是不是一个点号分隔的小写短横线路径）——不再查
//   清单，因此这个文件不再 import 任何清单（哪怕是精简版）；
// - 存在性/`$type` 校验搬到 node 端：`@ddmc-ds/tokens/manifest` 的 `isTokenOfKind`（与
//   `loadTokenManifest` 一样是 node 专属函数），供 `check:pages`（`packages/page`）与这里的测试直接
//   调用——下面 `isTokenOfKind` 那组测试就是"现在由校验器/测试而不是 ui 运行时契约做这件事"的证据。
import { isTokenOfKind, loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { describe, expect, it } from 'vitest'
import { resolveTokenVar, tokenPathSchema } from '../src/contract/token-ref.js'

describe('tokenPathSchema（ui 运行时，只做语法校验，不查清单）', () => {
  describe('color', () => {
    const schema = tokenPathSchema('color')

    it('接受语法合法的路径（点号分隔的小写短横线路径）', () => {
      expect(schema.safeParse('color.brand.default').success).toBe(true)
      expect(schema.safeParse('promo-bar.discount-bg').success).toBe(true)
      expect(schema.safeParse('dimension.0-5').success).toBe(true) // 数字/数字-数字编码的小数段
    })

    it('语法合法但清单里不存在的路径也会通过——存在性校验已经移到 node 端（见下方 isTokenOfKind）', () => {
      expect(schema.safeParse('not.a.real.path').success).toBe(true)
    })

    it('语法合法但 $type 不是 color 的真实路径也会通过——$type 校验已经移到 node 端', () => {
      expect(schema.safeParse('promo-bar.surge-bg').success).toBe(true) // 真实存在，但 $type: gradient
      expect(schema.safeParse('space.12').success).toBe(true) // 真实存在，但 $type: dimension
    })

    it('拒绝不是「点号分隔的小写短横线路径」的字符串', () => {
      expect(schema.safeParse('#FF0000').success).toBe(false)
      expect(schema.safeParse('ColorBrandDefault').success).toBe(false) // 大写
      expect(schema.safeParse('color').success).toBe(false) // 只有一段，没有点号
      expect(schema.safeParse('color..default').success).toBe(false) // 空段
      expect(schema.safeParse('').success).toBe(false)
    })
  })

  describe('gradient', () => {
    const schema = tokenPathSchema('gradient')

    it('接受语法合法的路径', () => {
      expect(schema.safeParse('promo-bar.surge-bg').success).toBe(true)
      expect(schema.safeParse('frenzy-price-tag.badge-gradient').success).toBe(true)
    })

    it('语法合法但 $type 不是 gradient 的真实路径也会通过——$type 校验已经移到 node 端', () => {
      expect(schema.safeParse('color.brand.default').success).toBe(true)
    })

    it('拒绝不是「点号分隔的小写短横线路径」的字符串', () => {
      expect(schema.safeParse('#FF0000').success).toBe(false)
    })
  })
})

describe('resolveTokenVar（ui 运行时，纯字符串计算，不查清单）', () => {
  it('把设计变量路径解析成对应的 CSS 变量引用', () => {
    expect(resolveTokenVar('color.brand.default')).toBe('var(--color-brand-default)')
    expect(resolveTokenVar('promo-bar.discount-bg')).toBe('var(--promo-bar-discount-bg)')
    expect(resolveTokenVar('promo-bar.surge-bg')).toBe('var(--promo-bar-surge-bg)')
  })

  it('对语法合法但清单里不存在的路径，只是计算出一个引用不到真实 CSS 变量的字符串，不再抛错——存在性校验已经移到 node 端（调用前应已经过 tokenPathSchema + isTokenOfKind 校验）', () => {
    expect(resolveTokenVar('not.a.real.path')).toBe('var(--not-a-real-path)')
  })
})

// fix round 1 #2：existence/$type 校验现在的权威实现在 `@ddmc-ds/tokens/manifest`（node 专属，
// 与 loadTokenManifest 同一个文件）。这里用本包真实构建产物验证它，证明"Tag 的取值到底存不存在、
// $type 对不对"这件事仍然有人在管，只是从 ui 运行时契约挪到了 node 端。
describe('isTokenOfKind（node 端权威校验，@ddmc-ds/tokens/manifest，fix round 1 #2）', () => {
  const manifest = loadLiteTokenManifest()

  it('已登记、$type 匹配的颜色类路径通过', () => {
    expect(isTokenOfKind(manifest, 'color.brand.default', 'color')).toBe(true)
    expect(isTokenOfKind(manifest, 'promo-bar.discount-bg', 'color')).toBe(true)
  })

  it('已登记、$type 匹配的渐变类路径通过', () => {
    expect(isTokenOfKind(manifest, 'promo-bar.surge-bg', 'gradient')).toBe(true)
    expect(isTokenOfKind(manifest, 'frenzy-price-tag.badge-gradient', 'gradient')).toBe(true)
  })

  it('拒绝不存在的路径（非法字符串，不是任意字符串都能通过）', () => {
    expect(isTokenOfKind(manifest, 'not.a.real.path', 'color')).toBe(false)
  })

  it('拒绝类型不对的已登记路径（渐变类路径当颜色用）', () => {
    expect(isTokenOfKind(manifest, 'promo-bar.surge-bg', 'color')).toBe(false)
  })

  it('拒绝非颜色类型的路径（尺寸类）', () => {
    expect(isTokenOfKind(manifest, 'space.12', 'color')).toBe(false)
  })

  it('拒绝颜色类路径当渐变用（类型不对）', () => {
    expect(isTokenOfKind(manifest, 'color.brand.default', 'gradient')).toBe(false)
  })

  it('拒绝不存在的渐变路径', () => {
    expect(isTokenOfKind(manifest, 'promo-bar.not-a-real-token', 'gradient')).toBe(false)
  })
})
