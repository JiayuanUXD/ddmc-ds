// Task 8 裁决 2：Tag 扩展自定义色调（tone）与渐变背景（gradient）。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Tag } from '../src/tag/Tag.js'
import { tagContract } from '../src/tag/tag.contract.js'

describe('Tag 契约：自定义色调/渐变的取值校验（裁决 2 第 3 条）', () => {
  it('tone.bg/tone.text 是已登记的颜色类设计变量路径时通过', () => {
    const result = tagContract.props.safeParse({
      tone: { bg: 'promo-bar.discount-bg', text: 'color.text.inverse' },
      children: '满折',
    })
    expect(result.success).toBe(true)
  })

  it('tone.text 不是已登记的设计变量路径（任意字符串）时拒绝', () => {
    const result = tagContract.props.safeParse({ tone: { text: '#FF0000' }, children: '满折' })
    expect(result.success).toBe(false)
  })

  it('tone.bg 传入渐变类路径（类型不对）时拒绝', () => {
    const result = tagContract.props.safeParse({
      tone: { bg: 'promo-bar.surge-bg', text: 'color.text.inverse' }, // surge-bg 是 $type: gradient
      children: '满折',
    })
    expect(result.success).toBe(false)
  })

  it('gradient 传入颜色类路径（类型不对）时拒绝', () => {
    const result = tagContract.props.safeParse({ gradient: 'color.brand.default', children: '膨胀' })
    expect(result.success).toBe(false)
  })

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
