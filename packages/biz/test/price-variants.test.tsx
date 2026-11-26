import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Price } from '../src/price/Price.js'
import { priceContract } from '../src/price/price.contract.js'
import { priceExamples } from '../src/price/price.examples.js'

describe('Price 价格组合', () => {
  it('划线原价与不划线对比售价的语义不同', () => {
    const html = renderToStaticMarkup(<Price size="card" value="36.76" tone="member" originalPrice="40.76" regularPrice="38.76" layout="stacked" />)
    expect(html).toContain('<s data-part="original"')
    expect(html).toContain('<span data-part="regular"')
    expect(html).toContain('¥38.76')
    expect(html).toContain('¥40.76')
  })
  it('购物车分别展示当前价和预估价，不自行换算', () => {
    const html = renderToStaticMarkup(<Price size="cart" value="12.8" estimatedValue="8.9" estimate="预估到手价" />)
    expect(html).toContain('12.8')
    expect(html).toContain('¥8.9')
    expect(html).toContain('预估到手价')
  })
  it('不带预估说明回调时箭头不可交互', () => {
    const html = renderToStaticMarkup(<Price size="detail" value="38.76" estimate="预估到手" regularPrice="40.76" />)
    expect(html).not.toContain('<button')
  })
  it('会员标识为装饰图片，普通价没有会员标识', () => {
    expect(renderToStaticMarkup(<Price size="card" value="38.76" />)).not.toContain('<img')
    const html = renderToStaticMarkup(<Price size="card" value="36.76" tone="member" />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('alt=""')
  })
  it('49 个设计组合全部通过契约校验，节点与示例名不重复', () => {
    expect(priceExamples).toHaveLength(49)
    expect(priceExamples.some(x => x.label.includes('定高'))).toBe(false)
    expect(priceContract.props.safeParse({ value: '38.76', layout: 'fixed' }).success).toBe(false)
    expect(new Set(priceExamples.map(x => x.node)).size).toBe(49)
    for (const x of priceExamples) expect(priceContract.props.safeParse(x.props).success, x.name).toBe(true)
  })
})
