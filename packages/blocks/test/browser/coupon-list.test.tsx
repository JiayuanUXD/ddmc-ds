import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { DeviceProvider } from '@ddmc-ds/ui'
import { couponListBlock } from '../../src/coupon-list/index.js'
import { couponCenterListBlock } from '../../src/coupon-center-list/index.js'
import { couponCenterListProps } from '../../src/coupon-center-list/coupon-center-list.contract.js'
import { demoBlockContext } from '../../src/define.js'

it('提单普通券与叠加券分别互斥，未选/非最优显示按钮，一键回到最大优惠', async () => {
  const coupons = [
    { id: 'A', title: 'A普通券', saving: 3 },
    { id: 'B', title: 'B叠加券', stackable: true, saving: 2 },
    { id: 'C', title: 'C叠加券', stackable: true, saving: 1 },
  ].map(coupon => ({ ...coupon, amount: String(coupon.saving), threshold: '满10元', expiry: '有效期至2026-12-31', selectionGroup: 'goods' }))
  function Example() {
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    return <DeviceProvider>{couponListBlock.render({ scene: 'checkout', title: '可用优惠券', grouped: true, coupons, selectedIds, recommendedIds: ['A', 'B'] }, demoBlockContext('selection', (event, ...args) => {
      if (event === 'select' || event === 'recommendedSelect') setSelectedIds((args[0] as { selectedIds: string[] }).selectedIds)
    }))}</DeviceProvider>
  }
  const screen = await render(<Example />)
  await expect.element(screen.getByText('请选择优惠券', { exact: true })).toBeVisible()
  await screen.getByRole('button', { name: '使用最大优惠' }).click()
  await expect.element(screen.getByRole('checkbox', { name: '选择A普通券' })).toBeChecked()
  await expect.element(screen.getByRole('checkbox', { name: '选择B叠加券' })).toBeChecked()
  expect(screen.container.querySelector('[data-part="coupon-selection-summary"]')!.textContent).toBe('已选中最大优惠，使用商品券2张，共抵扣¥5.00')
  expect(screen.getByRole('button', { name: '使用最大优惠' }).elements()).toHaveLength(0)
  await screen.getByRole('checkbox', { name: '选择C叠加券' }).click()
  await expect.element(screen.getByRole('checkbox', { name: '选择A普通券' })).toBeChecked()
  await expect.element(screen.getByRole('checkbox', { name: '选择B叠加券' })).not.toBeChecked()
  await expect.element(screen.getByRole('checkbox', { name: '选择C叠加券' })).toBeChecked()
  await screen.getByRole('button', { name: '使用最大优惠' }).click()
  await expect.element(screen.getByRole('checkbox', { name: '选择B叠加券' })).toBeChecked()
  await expect.element(screen.getByRole('checkbox', { name: '选择C叠加券' })).not.toBeChecked()
})

it('选券与展开范围把券id及新状态传给页面', async () => {
  const emit = vi.fn()
  const screen = await render(<DeviceProvider size="content">{couponListBlock.render({ title: '优惠券', coupons: [{ id: 'c1', amount: '7', threshold: '满100元', title: '测试券', expiry: '有效期至2026-12-31', scene: 'checkout' }, { id: 'c2', amount: '8', threshold: '满100元', title: '范围券', expiry: '有效期至2026-12-31', scope: '全场通用', scopeDetails: '限指定商品' }] }, demoBlockContext('coupons', emit))}</DeviceProvider>)
  await screen.getByRole('checkbox', { name: '选择测试券' }).click()
  expect(emit).toHaveBeenCalledWith('select', expect.objectContaining({ couponId: 'c1', checked: true, selectedIds: ['c1'] }))
  await screen.getByRole('button', { name: '全场通用' }).click()
  expect(emit).toHaveBeenCalledWith('scopeChange', { couponId: 'c2', expanded: true, expandedScopeIds: ['c2'] })
})

it('新版提单汇总与分组共用选券数据，商品券中的折扣券不重复分组', async () => {
  const emit = vi.fn()
  const screen = await render(<DeviceProvider size="content">{couponListBlock.render({ scene: 'checkout', title: '可用优惠券', grouped: true, selectedIds: ['c1', 'p1'], recommendedIds: ['c1', 'p1'], coupons: [
    { id: 'c1', amount: '2', threshold: '满109元', title: '满减券', expiry: '有效期至2026-12-31', scope: '全场通用', saving: 2, selectionGroup: 'goods' },
    { id: 'c2', amount: '8.8', kind: 'discount', threshold: '满999元', title: '折扣券', expiry: '有效期至2026-12-31', scope: '全场通用', saving: 1, selectionGroup: 'goods' },
    { id: 'p1', amount: '1', kind: 'packaging', threshold: '减免包装费', title: '包装券', expiry: '有效期至2026-12-31', scope: '全场通用', saving: 1, selectionGroup: 'packaging' },
  ] }, demoBlockContext('checkout-coupons', emit))}</DeviceProvider>)
  const summary = screen.container.querySelector('[data-part="coupon-selection-summary"]')!
  expect(summary.textContent).toBe('已选中最大优惠，使用商品券1张、包装券1张，共抵扣¥2.00')
  expect([...screen.container.querySelectorAll('p')].filter(el => el.textContent?.startsWith('商品券可选'))).toHaveLength(1)
  await screen.getByRole('checkbox', { name: '选择折扣券' }).click()
  expect(emit).toHaveBeenCalledWith('select', expect.objectContaining({ selectedIds: ['p1', 'c2'], discount: '-¥1.00' }))
})

it('提单只选配送、包装时顶部不显示金额，也不将它们计入商品券抵扣', async () => {
  const screen = await render(<DeviceProvider>{couponListBlock.render({ scene: 'checkout', title: '可用优惠券', grouped: true, selectedIds: ['d', 'p'], coupons: [
    { id: 'd', kind: 'delivery', title: '配送券', amount: '8', threshold: '仅限减免运费', expiry: '有效期至2026-12-31', saving: 5 },
    { id: 'p', kind: 'packaging', title: '包装券', amount: '8', threshold: '仅限减免包装费', expiry: '有效期至2026-12-31', saving: 1 },
  ] }, demoBlockContext('delivery-only'))}</DeviceProvider>)
  const summary = screen.container.querySelector('[data-part="coupon-selection-summary"]')!
  expect(summary.textContent).toBe('使用配送券1张、包装券1张')
  expect(summary.textContent).not.toMatch(/¥|抵扣/)
})

it('两个列表的待膨胀券独立上报膨胀与使用意图', async () => {
  const emit = vi.fn()
  const screen = await render(<DeviceProvider size="content">{couponListBlock.render({ title: '膨胀券', coupons: [{ id: 'expand1', type: 'member', button: 'expand', amount: '10', threshold: '满109元', title: '待膨胀', expiry: '有效期至2026-12-31' }] }, demoBlockContext('expansion', emit))}</DeviceProvider>)
  await screen.getByRole('button', { name: '去使用' }).click()
  expect(emit).toHaveBeenLastCalledWith('use', { couponId: 'expand1' })
  expect(emit).toHaveBeenCalledOnce()
  await screen.getByRole('button', { name: '立即膨胀' }).click()
  expect(emit).toHaveBeenLastCalledWith('claim', { couponId: 'expand1', claimedIds: ['expand1'] })
  await screen.unmount()
  emit.mockClear()
  const center = await render(<DeviceProvider size="content">{couponCenterListBlock.render(couponCenterListProps.parse({ activeTab: 'unused', items: [{ id: 'expand2', faceType: 'amount', faceValue: '10', title: '待膨胀', scope: '全场通用', expiry: '有效期至2026-12-31', memberBadge: true, actionMode: 'expand', status: 'unused' }] }), demoBlockContext('center', emit))}</DeviceProvider>)
  await center.getByRole('button', { name: '去使用' }).click()
  expect(emit).toHaveBeenLastCalledWith('usePress', { id: 'expand2' })
  expect(emit).toHaveBeenCalledOnce()
  await center.getByRole('button', { name: '立即膨胀' }).click()
  expect(emit).toHaveBeenLastCalledWith('expandPress', { id: 'expand2' })
})

it('优惠券页混合排列，保留输入顺序且不显示类型分组标题', async () => {
  const items = [
    { id: 'a', faceType: 'amount', faceValue: '7', title: '普通满减' },
    { id: 'b', faceType: 'text', faceValue: '配送券', title: '运费优惠' },
    { id: 'c', faceType: 'amount', faceValue: '3', title: '会员优惠', memberBadge: true, count: 3 },
    { id: 'd', faceType: 'text', faceValue: '包装券', title: '包装优惠' },
  ].map(item => ({ memberBadge: false, ...item, expiry: '有效期至2026-12-31', scope: '全场通用' }))
  const screen = await render(<DeviceProvider size="content">{couponCenterListBlock.render(couponCenterListProps.parse({ items, grouped: false }), demoBlockContext('mixed'))}</DeviceProvider>)
  expect([...screen.container.querySelectorAll('[data-part="coupon-title"]')].map(el => el.textContent)).toEqual(['普通满减', '运费优惠', '会员优惠', '包装优惠'])
  expect([...screen.container.querySelectorAll('p')].filter(el => ['商品券', '配送券', '包装券'].includes(el.textContent ?? ''))).toHaveLength(0)
  expect(screen.container.querySelectorAll('[data-part="coupon-stack"]')).toHaveLength(1)
})

it('历史券按已使用与已失效分别筛选，包装券与数量叠层仍可展示', async () => {
  const items = [
    { id: 'used', status: 'history', actionMode: 'used', faceType: 'text', faceValue: '包装券', title: '已用包装券', count: 6 },
    { id: 'expired', status: 'history', actionMode: 'expired', faceValue: '7', title: '失效金额券' },
  ].map(item => ({ ...item, memberBadge: false, expiry: '有效期至2026-10-31', scope: '全场通用', scopeDetails: '完整使用规则' }))
  const screen = await render(<DeviceProvider size="content">{couponCenterListBlock.render(couponCenterListProps.parse({ activeTab: 'history', historyTab: 'used', items }), demoBlockContext('history'))}</DeviceProvider>)
  expect([...screen.container.querySelectorAll('[data-part="coupon-title"]')].map(el => el.textContent)).toEqual(['已用包装券'])
  expect(screen.container.querySelector('[data-part="coupon-status-stamp"]')?.getAttribute('alt')).toBe('已使用')
  expect(screen.container.querySelector('[data-part="coupon-stack"]')).not.toBeNull()
  expect(screen.container.querySelectorAll('[data-part="coupon-scope-divider"]')).toHaveLength(1)
})
