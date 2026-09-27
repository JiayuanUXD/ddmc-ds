// Task 8 裁决 2：Tag 扩展自定义色调（tone）与渐变背景（gradient）。
import { isTokenOfKind, loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Tag } from '../src/tag/Tag.js'
import { tagContract } from '../src/tag/tag.contract.js'
import type { TagTone } from '../src/tag/Tag.js'

describe('Tag 契约：自定义色调/渐变的语法校验（裁决 2 第 3 条；fix round 1 #2 之后，只做语法检查，见 token-ref.test.ts）', () => {
  it('tone.bg/tone.text 是已登记的颜色类设计变量路径时通过', () => {
    const result = tagContract.props.safeParse({
      tone: { bg: 'promo-bar.discount-bg', text: 'color.text.inverse' },
      children: '满折',
    })
    expect(result.success).toBe(true)
  })

  it('tone.text 不是「点号分隔的小写短横线路径」时拒绝（语法错误，fix round 1 之后契约层仍然会拒绝）', () => {
    const result = tagContract.props.safeParse({ tone: { text: '#FF0000' }, children: '满折' })
    expect(result.success).toBe(false)
  })

  // fix round 1 #2（ruling P3-R16）之前，这里还有两条"传入类型不对的已登记路径时拒绝"的用例
  // （tone.bg 传渐变路径、gradient 传颜色路径）——那两种情况现在语法上仍然合法，契约层的 zod schema
  // 不再拒绝，$type 是否匹配移到 node 端权威校验，见下方"Tag 契约：自定义色调/渐变的存在性与 $type
  // 校验"与 token-ref.test.ts 的 isTokenOfKind 测试。

  it('gradient 是已登记的渐变类设计变量路径时通过', () => {
    const result = tagContract.props.safeParse({ gradient: 'promo-bar.surge-bg', tone: { text: 'promo-bar.surge-text' }, children: '膨胀' })
    expect(result.success).toBe(true)
  })

  it('tone 省略 bg（渐变场景不需要纯色背景）时仍然合法', () => {
    const result = tagContract.props.safeParse({ gradient: 'promo-bar.top-tag-bg', tone: { text: 'promo-bar.top-tag-text' }, children: 'TOP' })
    expect(result.success).toBe(true)
  })

  it('tone 缺少必填的 text 时拒绝', () => {
    const result = tagContract.props.safeParse({ tone: { bg: 'color.brand.default' }, children: '自营' })
    expect(result.success).toBe(false)
  })
})

// fix round 1 #2（ruling P3-R16）："Tests must still prove...demos in the ui catalog are still checked
// against the manifest"：契约层的 zod schema 不再做存在性/$type 校验后，目录里的示例（这里用
// `tagContract.variants`——`packages/ui/test/catalog.test.ts` 已经保证每个变体都有一个同名示例，
// 检查变体等价于检查目录里的示例）需要有别的东西继续对着清单校验，不能变成"看起来校验了，其实
// 清单里已经不存在/类型不对也不会被任何人发现"。这里直接调用 node 端权威实现
// （`@ddmc-ds/tokens/manifest` 的 `isTokenOfKind`）逐一核对。
describe('Tag 契约：自定义色调/渐变的存在性与 $type 校验（node 端，fix round 1 #2）', () => {
  const manifest = loadLiteTokenManifest()

  function expectValidTone(tone: TagTone | undefined, variantName: string): void {
    if (!tone) return
    if (tone.bg) expect(isTokenOfKind(manifest, tone.bg, 'color'), `变体 "${variantName}" 的 tone.bg "${tone.bg}"`).toBe(true)
    if (tone.border) expect(isTokenOfKind(manifest, tone.border, 'color'), `变体 "${variantName}" 的 tone.border "${tone.border}"`).toBe(true)
    expect(isTokenOfKind(manifest, tone.text, 'color'), `变体 "${variantName}" 的 tone.text "${tone.text}"`).toBe(true)
  }

  for (const variant of tagContract.variants ?? []) {
    const props = variant.props as { tone?: TagTone; gradient?: string }
    if (!props.tone && !props.gradient) continue // 没有自定义色调/渐变的变体（basic-green 等）与本组校验无关
    it(`变体 "${variant.name}" 的 tone/gradient 都是已登记、$type 正确的设计变量路径`, () => {
      expectValidTone(props.tone, variant.name)
      if (props.gradient) expect(isTokenOfKind(manifest, props.gradient, 'gradient'), `变体 "${variant.name}" 的 gradient "${props.gradient}"`).toBe(true)
    })
  }

  // 对应 fix round 1 之前在 zod 契约层做的两条"类型不对时拒绝"用例（见上方语法校验 describe 块的
  // 注释）：现在由这里的 node 端函数发现，而不是契约的 safeParse。
  it('（回归）能发现 tone.bg 传成渐变类路径这种类型错误', () => {
    expect(isTokenOfKind(manifest, 'promo-bar.surge-bg', 'color')).toBe(false) // surge-bg 是 $type: gradient
  })

  it('（回归）能发现 gradient 传成颜色类路径这种类型错误', () => {
    expect(isTokenOfKind(manifest, 'color.brand.default', 'gradient')).toBe(false)
  })
})

describe('Tag 渲染：自定义色调/渐变解析成 CSS 变量（裁决 2 第 2、4 条）', () => {
  it('传入 tone 时背景/文字色使用 tone 的取值，忽略 color 预设', () => {
    const html = renderToStaticMarkup(
      <Tag color="green" tone={{ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }}>
        满折
      </Tag>,
    )
    expect(html).toContain('background:var(--promo-bar-discount-bg)')
    expect(html).toContain('color:var(--color-text-inverse)')
    // 不应该出现 color="green" 预设会用到的品牌色变量
    expect(html).not.toContain('--color-brand-default')
  })

  it('传入 tone.border 时渲染实线描边，边框宽度与 outline/dashed 变体一致（0.5px hairline）', () => {
    const html = renderToStaticMarkup(
      <Tag tone={{ bg: 'promo-bar.gold-chip-bg', border: 'promo-bar.gold-chip-border', text: 'promo-bar.gold-chip-text' }}>满55减4</Tag>,
    )
    expect(html).toContain('border-color:var(--promo-bar-gold-chip-border)')
    expect(html).toContain('border-style:solid')
    expect(html).toContain('border-width:var(--size-0-5)')
  })

  it('没有 tone.border 时不渲染描边', () => {
    const html = renderToStaticMarkup(<Tag tone={{ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }}>满折</Tag>)
    expect(html).not.toContain('border-style')
  })

  it('传入 gradient 时背景使用 background-image 渐变，覆盖 tone.bg', () => {
    const html = renderToStaticMarkup(
      <Tag gradient="promo-bar.surge-bg" tone={{ border: 'promo-bar.surge-border', text: 'promo-bar.surge-text' }}>
        膨胀
      </Tag>,
    )
    expect(html).toContain('background-image:var(--promo-bar-surge-bg)')
    expect(html).not.toContain('background:var(')
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Tag tone={{ bg: 'promo-bar.discount-bg', text: 'color.text.inverse' }}>满折</Tag>)
    expect(html).toContain(`data-ddmc-component="${tagContract.name}"`)
  })
})

describe('Tag 渲染：不传 tone/gradient 时行为与既有预设完全一致（回归保护，既有基准图不应变化）', () => {
  it('默认 basic/green：背景色取品牌浅底色，文字取品牌色，与裁决 2 之前的实现一致', () => {
    const html = renderToStaticMarkup(<Tag>自营</Tag>)
    expect(html).toContain('background:var(--color-brand-subtle)')
    expect(html).toContain('color:var(--color-brand-default)')
  })

  it('solid/red：背景取品牌红，文字取反色（白），不受 tone/gradient 新逻辑影响', () => {
    const html = renderToStaticMarkup(
      <Tag variant="solid" color="red">
        秒杀
      </Tag>,
    )
    expect(html).toContain('background:var(--color-status-error)')
    expect(html).toContain('color:var(--color-text-inverse)')
  })
})
