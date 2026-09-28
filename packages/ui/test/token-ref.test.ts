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
import { z } from 'zod'
import { resolveTokenVar, tokenPathSchema, walkTokenKindFields } from '../src/contract/token-ref.js'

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

// 阶段 3 修复轮 Track D（final-review.md I4）：tokenPathSchema 现在把 kind 记成
// `.meta({ tokenKind: kind })`，`walkTokenKindFields` 靠这个标注递归找出 props 对象里每一处
// token-path 字段的实际取值，供 `@ddmc-ds/page` 的校验器逐条跑 `isTokenOfKind`。
describe('tokenPathSchema 标注 .meta({ tokenKind })（Track D，供 manifest 生成 enum、校验器识别字段）', () => {
  it('color()/gradient() 各自标上对应的 tokenKind，且不影响已有的 label/description 覆盖', () => {
    expect(tokenPathSchema('color').meta()).toMatchObject({ tokenKind: 'color' })
    expect(tokenPathSchema('gradient').meta()).toMatchObject({ tokenKind: 'gradient' })
    const withLabel = tokenPathSchema('color').optional().meta({ label: '背景色' })
    // .optional() 包一层之后，.meta({label}) 挂在新的 wrapper 上；两次 meta() 分别在不同对象上，
    // 但 z.toJSONSchema 会把两者合并进同一个字段节点（见 token-ref.ts 顶部注释与下面的 JSON Schema 断言）。
    expect(withLabel.meta()).toEqual({ label: '背景色' })
    const schema = z.object({ bg: withLabel })
    expect(z.toJSONSchema(schema, { unrepresentable: 'any' }).properties).toMatchObject({
      bg: { label: '背景色', tokenKind: 'color', type: 'string' },
    })
  })
})

describe('walkTokenKindFields（Track D：递归找出 props 对象里每一处 tokenKind 字段的取值）', () => {
  it('顶层字段：必填的 color 字段', () => {
    const schema = z.object({ tone: tokenPathSchema('color').meta({ label: '色调' }) })
    expect(walkTokenKindFields(schema, { tone: 'color.brand.default' })).toEqual([{ path: ['tone'], kind: 'color', value: 'color.brand.default' }])
  })

  it('可选字段未传时不产生任何结果（不是"取到 undefined 报错"）', () => {
    const schema = z.object({ tone: tokenPathSchema('color').optional().meta({ label: '色调' }) })
    expect(walkTokenKindFields(schema, {})).toEqual([])
    expect(walkTokenKindFields(schema, { tone: undefined })).toEqual([])
  })

  it('嵌套对象（仿 Tag 的 tone.{bg,border,text}）：递归下钻，各自带上正确的 path', () => {
    const toneSchema = z.object({
      bg: tokenPathSchema('color').optional().meta({ label: '背景色' }),
      border: tokenPathSchema('color').optional().meta({ label: '描边色' }),
      text: tokenPathSchema('color').meta({ label: '文字色' }),
    })
    const schema = z.object({
      tone: toneSchema.optional().meta({ label: '色调' }),
      gradient: tokenPathSchema('gradient').optional().meta({ label: '渐变' }),
    })
    const value = { tone: { bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }, gradient: 'promo-bar.surge-bg' }
    const result = walkTokenKindFields(schema, value)
    expect(result).toEqual(
      expect.arrayContaining([
        { path: ['tone', 'bg'], kind: 'color', value: 'promo-bar.discount-bg' },
        { path: ['tone', 'text'], kind: 'color', value: 'color.text.inverse' },
        { path: ['gradient'], kind: 'gradient', value: 'promo-bar.surge-bg' },
      ]),
    )
    // border 未传，且 tone 整体不是数组/tokenKind 字段本身——只应该有这 3 条结果，不多不少
    expect(result).toHaveLength(3)
  })

  it('数组字段：每个元素各自递归（仿 PromoBar 的 rows[] 若含 tokenKind 字段）', () => {
    const rowSchema = z.object({ accent: tokenPathSchema('color').optional().meta({ label: '强调色' }) })
    const schema = z.object({ rows: z.array(rowSchema).meta({ label: '行' }) })
    const value = { rows: [{ accent: 'color.brand.default' }, {}, { accent: 'color.price.default' }] }
    expect(walkTokenKindFields(schema, value)).toEqual([
      { path: ['rows', 0, 'accent'], kind: 'color', value: 'color.brand.default' },
      { path: ['rows', 2, 'accent'], kind: 'color', value: 'color.price.default' },
    ])
  })

  it('没有任何 tokenKind 字段的 schema：返回空数组，不报错', () => {
    const schema = z.object({ count: z.number().meta({ label: '数量' }) })
    expect(walkTokenKindFields(schema, { count: 3 })).toEqual([])
  })

  it('值的结构与 schema 对不上（如整体传了非对象）时不抛异常，只是找不到任何字段', () => {
    const schema = z.object({ tone: tokenPathSchema('color').meta({ label: '色调' }) })
    expect(walkTokenKindFields(schema, null)).toEqual([])
    expect(walkTokenKindFields(schema, 'not-an-object')).toEqual([])
  })
})
