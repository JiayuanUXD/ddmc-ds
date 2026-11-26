import { describe, expect, it } from 'vitest'
import { addCartProduct } from '../src/cart-session.js'
const line = { id: 'existing', title: '气泡水', image: '/soda.png', price: '8.9', quantity: 2, checked: false }
const other = { ...line, id: 'other', title: '鸡蛋', image: '/eggs.png' }
const state = { lines: { existing: line, other }, quantities: { existing: 2, other: 5 }, checkedIds: ['other'], addedIds: [] }
describe('共享购物车加购', () => {
  it('同款同价累加已有行并选中，保留其他楼层的选择和数量', () => {
    const result = addCartProduct(state, { ...line, price: '8.90' })
    expect(Object.keys(result.lines)).toHaveLength(2)
    expect(result.quantities).toEqual({ existing: 3, other: 5 })
    expect(result.checkedIds).toEqual(['other', 'existing'])
    expect(result.addedIds).toEqual([])
    expect(state.quantities.existing).toBe(2)
  })
  it('不同报价不混用换购价，新增行连续加购合并为同一行', () => {
    const once = addCartProduct(state, { ...line, price: '6.9' })
    const twice = addCartProduct(once, { ...line, price: '6.9' })
    expect(twice.addedIds).toEqual(['added-1'])
    expect(twice.quantities['added-1']).toBe(2)
    expect(twice.lines['added-1']?.price).toBe('6.9')
    expect(twice.quantities.existing).toBe(2)
  })
  it('连续加购遵守数量控件的999件上限', () => {
    const result = addCartProduct({ ...state, quantities: { existing: 999, other: 5 } }, line)
    expect(result.quantities.existing).toBe(999)
  })
})
