// 视觉来源：Figma AJikPirZmrpaP59L6Gqhnn 10145:21485。今日疯抢场次专属价格标签：
// 左侧 ¥价格，右侧渐变红底"抢"角标（chevron 造型，CSS clip-path，不是图标/SVG）。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FrenzyPriceTag } from '../src/frenzy-price-tag/FrenzyPriceTag.js'
import { frenzyPriceTagContract } from '../src/frenzy-price-tag/frenzy-price-tag.contract.js'

describe('FrenzyPriceTag', () => {
  it('渲染 ¥ 前缀、价格数字与"抢"角标文字', () => {
    const html = renderToStaticMarkup(<FrenzyPriceTag price="5.8" />)
    expect(html).toContain('¥')
    expect(html).toContain('5.8')
    expect(html).toContain('抢')
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<FrenzyPriceTag price="5.8" />)
    expect(html).toContain(`data-ddmc-component="${frenzyPriceTagContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${frenzyPriceTagContract.version}"`)
  })

  it('文字被拆成"¥"/价格/"抢"三段，朗读顺序会丢失语境，因此提供组合的无障碍名称', () => {
    const html = renderToStaticMarkup(<FrenzyPriceTag price="19.88" />)
    expect(html).toContain('aria-label="疯抢价 ¥19.88"')
  })

  it('角标背景是渐变（frenzy-price-tag.badge-gradient），不是纯色', () => {
    const html = renderToStaticMarkup(<FrenzyPriceTag price="5.8" />)
    expect(html).toContain('background-image:var(--frenzy-price-tag-badge-gradient)')
  })

  it('不同价格渲染不同文字内容', () => {
    const a = renderToStaticMarkup(<FrenzyPriceTag price="5.8" />)
    const b = renderToStaticMarkup(<FrenzyPriceTag price="190.88" />)
    expect(a).toContain('5.8')
    expect(b).toContain('190.88')
    expect(a).not.toContain('190.88')
  })
})
