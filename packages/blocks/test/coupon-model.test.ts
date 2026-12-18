import { describe, expect, it } from 'vitest'
import { addGatherProduct, couponSelection, selectCoupon, summarizeCoupons } from '../src/coupon-model.js'

describe('优惠券页面状态', () => {
  it('提单仅商品券计入展示金额，配送和包装保留选择但不产生金额文案', () => {
    const coupons = [{ id: 'g', saving: 2 }, { id: 'd', kind: 'delivery', saving: 5 }, { id: 'p', kind: 'packaging', saving: 1 }]
    expect(couponSelection(coupons, ['g', 'd', 'p'], 97, true)).toMatchObject({ selectedIds: ['g', 'd', 'p'], discount: '-¥2.00', payable: '95.00', summary: '已选3张优惠券，共抵扣¥2.00' })
    expect(couponSelection(coupons, ['d', 'p'], 97, true)).toMatchObject({ selectedIds: ['d', 'p'], discount: '', payable: '97.00', summary: '已选2张优惠券' })
    expect(couponSelection(coupons, [], 97, true)).toMatchObject({ discount: '', payable: '97.00', summary: '未选择优惠券' })
    expect(summarizeCoupons(coupons, ['g', 'd', 'p'], true).total).toBe('2.00')
  })
  it('同类普通券、叠加券各自互斥，允许A+B或A+C，禁止B+C和A+B+C', () => {
    const coupons = [
      { id: 'A', selectionGroup: 'goods', saving: 2 },
      { id: 'B', selectionGroup: 'goods', stackable: true, saving: 1 },
      { id: 'C', selectionGroup: 'goods', stackable: true, saving: 0.5 },
      { id: 'D', selectionGroup: 'goods', saving: 1.5 },
      { id: 'delivery', selectionGroup: 'delivery', saving: 3 },
    ]
    expect(selectCoupon(coupons, ['A'], 'B', true).selectedIds).toEqual(['A', 'B'])
    expect(selectCoupon(coupons, ['A', 'B'], 'C', true).selectedIds).toEqual(['A', 'C'])
    expect(selectCoupon(coupons, ['B'], 'C', true).selectedIds).toEqual(['C'])
    expect(selectCoupon(coupons, ['A', 'B'], 'D', true).selectedIds).toEqual(['B', 'D'])
    expect(selectCoupon(coupons, ['A', 'B'], 'B', false).selectedIds).toEqual(['A'])
    expect(couponSelection(coupons, ['A', 'B', 'C', 'delivery'], 10)).toMatchObject({ selectedIds: ['A', 'C', 'delivery'], discount: '-¥5.50', payable: '4.50' })
  })
  const items = [{ id: 'goods', saving: 0.1 }, { id: 'ship-a', selectionGroup: 'delivery', saving: 0.2 }, { id: 'ship-b', selectionGroup: 'delivery', saving: 0.3 }]
  it('同组替换而不影响商品券，去重并排除不存在的ID', () => {
    expect(selectCoupon(items, ['goods', 'goods', 'ship-a', 'missing'], 'ship-b', true).selectedIds).toEqual(['goods', 'ship-b'])
  })
  it('金额按分相加，待支付不为负，取消选择同步金额', () => {
    expect(selectCoupon(items, ['goods'], 'ship-a', true, 0.25)).toMatchObject({ discount: '-¥0.30', payable: '0.00' })
    expect(selectCoupon(items, ['goods', 'ship-a'], 'ship-a', false, 1)).toMatchObject({ discount: '-¥0.10', payable: '0.90' })
  })
  it('分类摘要忽略不存在及重复ID，按分汇总', () => {
    expect(summarizeCoupons([{ id: 'g', saving: 0.1 }, { id: 'p', kind: 'packaging', saving: 0.2 }], ['g', 'g', 'p', 'missing'])).toEqual({ ids: ['g', 'p'], total: '0.30', groups: [{ key: 'goods', label: '商品券', count: 1 }, { key: 'packaging', label: '包装券', count: 1 }] })
  })
  it('连续加购保留数量并准确合计小数', () => {
    const products = [{ id: 'a', price: '0.10' }, { id: 'b', price: '0.20' }]
    expect(addGatherProduct(products, [{ id: 'a', quantity: 1 }], 'b')).toMatchObject({ quantities: [{ id: 'a', quantity: 1 }, { id: 'b', quantity: 1 }], count: 2, total: '¥0.30' })
  })
})
