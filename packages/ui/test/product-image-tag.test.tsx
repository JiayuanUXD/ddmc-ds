// 视觉来源：~/App/ddds/src/components/商品图标签-单/（只读）。6 个「类型」变体 1:1 对应 tone。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ProductImageTag } from '../src/product-image-tag/ProductImageTag.js'
import { productImageTagContract } from '../src/product-image-tag/product-image-tag.contract.js'

describe('ProductImageTag', () => {
  it('渲染传入的文字，文字内容本身就是无障碍名称（不额外附加 aria-label）', () => {
    const html = renderToStaticMarkup(<ProductImageTag tone="pink">限时抢</ProductImageTag>)
    expect(html).toContain('限时抢')
    expect(html).not.toContain('aria-label')
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<ProductImageTag tone="pink">限时抢</ProductImageTag>)
    expect(html).toContain(`data-ddmc-component="${productImageTagContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${productImageTagContract.version}"`)
  })

  describe('6 个色底变体（pink/orange/yellow/green 纯色底白字；red/gray 白底描边）', () => {
    it.each(['pink', 'orange', 'yellow', 'green'] as const)('%s：纯色底 + 白字，没有描边', (tone) => {
      const html = renderToStaticMarkup(<ProductImageTag tone={tone}>自营</ProductImageTag>)
      expect(html).toContain('color:var(--color-text-inverse)')
      expect(html).not.toContain('border-style')
    })

    it('red：白底 + 红字 + 红色描边', () => {
      const html = renderToStaticMarkup(<ProductImageTag tone="red">已下架</ProductImageTag>)
      expect(html).toContain('background:var(--color-bg-card)')
      expect(html).toContain('color:var(--product-image-tag-text-red)')
      expect(html).toContain('border-color:var(--product-image-tag-border-red)')
      expect(html).toContain('border-style:solid')
    })

    it('gray：白底 + 灰字 + 灰色描边', () => {
      const html = renderToStaticMarkup(<ProductImageTag tone="gray">已售罄</ProductImageTag>)
      expect(html).toContain('background:var(--color-bg-card)')
      expect(html).toContain('color:var(--product-image-tag-text-gray)')
      expect(html).toContain('border-color:var(--product-image-tag-border-gray)')
    })
  })

  it('不同 tone 渲染不同背景变量（各自独立取值，不共用一个色板）', () => {
    const pink = renderToStaticMarkup(<ProductImageTag tone="pink">A</ProductImageTag>)
    const orange = renderToStaticMarkup(<ProductImageTag tone="orange">A</ProductImageTag>)
    const yellow = renderToStaticMarkup(<ProductImageTag tone="yellow">A</ProductImageTag>)
    const green = renderToStaticMarkup(<ProductImageTag tone="green">A</ProductImageTag>)
    expect(pink).toContain('background:var(--product-image-tag-bg-pink)')
    expect(orange).toContain('background:var(--product-image-tag-bg-orange)')
    expect(yellow).toContain('background:var(--product-image-tag-bg-yellow)')
    expect(green).toContain('background:var(--product-image-tag-bg-green)')
  })
})
