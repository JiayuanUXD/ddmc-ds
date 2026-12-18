/** 优惠券页面的状态转换，与搜索的 search-model 一样由楼层调用，组件只展示。 */
export interface CouponSelectionItem { id: string; selectionGroup?: string; stackable?: boolean; saving?: number; kind?: string }
const toCents = (amount: number) => Math.round(amount * 100)
const selectionKey = (item: CouponSelectionItem) => item.selectionGroup ? JSON.stringify([item.selectionGroup, !!item.stackable]) : item.id
const isGoodsCoupon = (item: CouponSelectionItem) => !['delivery', 'packaging'].includes(item.kind ?? item.selectionGroup ?? '')

/** 普通券和叠加券是各组内两个互斥名额；过滤无效ID，并修正旧选择中的重复名额。 */
export function couponSelection(items: CouponSelectionItem[], ids: string[], subtotalBeforeCoupons?: number, goodsOnly = false) {
  const selected = new Map<string, string>()
  for (const id of ids) {
    const item = items.find(candidate => candidate.id === id)
    if (item) { const key = selectionKey(item); selected.delete(key); selected.set(key, id) }
  }
  const selectedIds = [...selected.values()]
  const amountItems = items.filter(candidate => selectedIds.includes(candidate.id) && (!goodsOnly || isGoodsCoupon(candidate)))
  const showAmount = !goodsOnly || amountItems.length > 0
  const cents = amountItems.reduce((sum, candidate) => sum + toCents(candidate.saving ?? 0), 0)
  const total = (cents / 100).toFixed(2)
  return { selectedIds, discount: showAmount ? `-¥${total}` : '', payable: subtotalBeforeCoupons === undefined ? undefined : (Math.max(0, toCents(subtotalBeforeCoupons) - cents) / 100).toFixed(2), summary: selectedIds.length ? `已选${selectedIds.length}张优惠券${showAmount ? `，共抵扣¥${total}` : ''}` : '未选择优惠券' }
}

export function selectCoupon(items: CouponSelectionItem[], current: string[], couponId: string, checked: boolean, subtotalBeforeCoupons?: number, goodsOnly = false) {
  const item = items.find(candidate => candidate.id === couponId)
  const previous = couponSelection(items, current).selectedIds
  const selectedIds = item && checked
    ? [...previous.filter(id => id !== couponId && selectionKey(items.find(candidate => candidate.id === id)!) !== selectionKey(item)), couponId]
    : previous.filter(id => id !== couponId)
  return {
    couponId, checked, ...couponSelection(items, selectedIds, subtotalBeforeCoupons, goodsOnly),
  }
}

export function addGatherProduct(products: { id: string; price: string }[], current: { id: string; quantity: number }[], id: string) {
  const next = new Map(current.map(item => [item.id, item.quantity]))
  next.set(id, (next.get(id) ?? 0) + 1)
  const quantities = [...next].map(([id, quantity]) => ({ id, quantity }))
  const count = quantities.reduce((sum, item) => sum + item.quantity, 0)
  const cents = products.reduce((sum, product) => sum + toCents(Number(product.price)) * (next.get(product.id) ?? 0), 0)
  return { id, quantities, count, total: `¥${(cents / 100).toFixed(2)}` }
}

export function summarizeCoupons(items: CouponSelectionItem[], selectedIds: string[], goodsOnly = false) {
  const selected = items.filter(item => selectedIds.includes(item.id))
  const groups = [
    { key: 'goods', label: '商品券', count: selected.filter(item => item.kind !== 'delivery' && item.kind !== 'packaging').length },
    { key: 'delivery', label: '配送券', count: selected.filter(item => item.kind === 'delivery').length },
    { key: 'packaging', label: '包装券', count: selected.filter(item => item.kind === 'packaging').length },
  ].filter(group => group.count > 0)
  return { ids: selected.map(item => item.id), total: (selected.filter(item => !goodsOnly || isGoodsCoupon(item)).reduce((sum, item) => sum + toCents(item.saving ?? 0), 0) / 100).toFixed(2), groups }
}
