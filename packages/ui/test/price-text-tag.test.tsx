// 视觉来源：Figma AJikPirZmrpaP59L6Gqhnn 10145:67460。今日疯抢场景中非标准疯抢价的特殊
// 价格标签，3 种风格：pinkPrice=粉底价格（可带划线原价）、pinkText=粉底文字、redText=红底文字。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PriceTextTag } from '../src/price-text-tag/PriceTextTag.js'
import { priceTextTagContract } from '../src/price-text-tag/price-text-tag.contract.js'

describe('PriceTextTag', () => {
  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<PriceTextTag variant="pinkText" text="尝鲜价¥16.55" />)
    expect(html).toContain(`data-ddmc-component="${priceTextTagContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${priceTextTagContract.version}"`)
  })

  describe('pinkPrice：粉底价格', () => {
    it('渲染 ¥ + 价格数字', () => {
      const html = renderToStaticMarkup(<PriceTextTag variant="pinkPrice" price="6.5" />)
      expect(html).toContain('¥6.5')
    })

    it('不传 originalPrice 时不渲染划线原价，无需无障碍名称', () => {
      const html = renderToStaticMarkup(<PriceTextTag variant="pinkPrice" price="6.5" />)
      expect(html).not.toContain('line-through')
      expect(html).not.toContain('aria-label')
    })

    it('传 originalPrice 时渲染划线原价，并提供"原价/现价"组合的无障碍名称（否则朗读顺序会丢失哪个是原价）', () => {
      const html = renderToStaticMarkup(<PriceTextTag variant="pinkPrice" price="6.5" originalPrice="23.88" />)
      expect(html).toContain('¥23.88')
      expect(html).toContain('text-decoration:line-through')
      expect(html).toContain('aria-label="原价 ¥23.88，现价 ¥6.5"')
    })
  })

  describe('pinkText / redText：文字风格', () => {
    it('pinkText 渲染传入的文字，粉底红字', () => {
      const html = renderToStaticMarkup(<PriceTextTag variant="pinkText" text="尝鲜价¥16.55" />)
      expect(html).toContain('尝鲜价¥16.55')
      expect(html).toContain('color:var(--color-price-default)')
    })

    it('redText 渲染传入的文字，红底白字', () => {
      const html = renderToStaticMarkup(<PriceTextTag variant="redText" text="补贴价¥99.9" />)
      expect(html).toContain('补贴价¥99.9')
      expect(html).toContain('color:var(--color-text-inverse)')
      expect(html).toContain('background:var(--color-status-error)')
    })
  })
})
