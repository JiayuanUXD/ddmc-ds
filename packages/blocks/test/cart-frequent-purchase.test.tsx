import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { cartFrequentPurchaseBlock as block } from '../src/cart-frequent-purchase/index.js'
import type { BlockContext } from '../src/define.js'
const ctx: BlockContext = { id: 'frequent', emit: () => {}, handler: () => undefined }
const product = (id: string, purchaseCount: number, discountRate: number, outOfStock = false) => ({ id, title: id, image: '/product.png', price: '8.9', purchaseCount, discountRate, outOfStock })
const products = [product('少买有折扣', 1, 0.5), product('常买缺货', 10, 0.9, true), product('常买有货', 5, 0.8)]
function html(props: Record<string, unknown>) { return renderToStaticMarkup(block.render(block.props.parse({ products, ...props }), ctx)) }
describe('我常买两种展示与受控列表', () => {
  it('购买次数默认降序，升序时列表真实反转', () => {
    const desc = html({ variant: 'list' }), asc = html({ variant: 'list', ascending: true })
    expect(desc.indexOf('alt="常买缺货"')).toBeLessThan(desc.indexOf('alt="少买有折扣"'))
    expect(asc.indexOf('alt="少买有折扣"')).toBeLessThan(asc.indexOf('alt="常买缺货"'))
  })
  it('折扣依据折扣率排序，有货会排除缺货项', () => {
    const discount = html({ filter: 'discount' }), available = html({ filter: 'in-stock' })
    expect(discount.indexOf('alt="少买有折扣"')).toBeLessThan(discount.indexOf('alt="常买有货"'))
    expect(available).not.toContain('alt="常买缺货"')
    expect(available).toContain('alt="常买有货"')
  })
  it('分组状态默认展示两条，展开后显示剩余商品；无外部事件不生成假按钮', () => {
    const collapsed = html({ variant: 'grouped' }), expanded = html({ variant: 'grouped', expanded: true })
    expect(collapsed).not.toContain('alt="常买有货"')
    expect(expanded).toContain('alt="常买有货"')
    expect(collapsed).toContain('展开更多')
    expect(expanded).toContain('收起')
    expect((collapsed.match(/<button[^>]*>/g) ?? []).filter(tag => !tag.includes('disabled'))).toEqual([])
  })
})
