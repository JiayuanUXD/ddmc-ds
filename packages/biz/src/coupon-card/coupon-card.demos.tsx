import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { DeviceProvider, type Demo } from '@ddmc-ds/ui'
import { CouponCard, type CouponCardProps } from './CouponCard.js'
import { couponCardContract } from './coupon-card.contract.js'

type DemoAction = (action: { commit: () => void }) => void
interface CouponDemoProps {
  initial: CouponCardProps
  onScopePress?: DemoAction
  onScopeChange?: DemoAction
  onUsePress?: DemoAction
  onButtonPress?: DemoAction
  onSelect?: DemoAction
}
function CouponDemo({ initial, ...actions }: CouponDemoProps) {
  const [claimed, setClaimed] = useState(false)
  const [selected, setSelected] = useState(initial.selected ?? false)
  const [scopeOpen, setScopeOpen] = useState(initial.defaultScopeExpanded ?? false)
  const [showProducts, setShowProducts] = useState(false)
  const perform = (action: DemoAction | undefined, commit: () => void) => action ? action({ commit }) : commit()
  const button = claimed ? 'use' : initial.button ?? 'use'
  return <DeviceProvider size="content"><div className="px-9 pt-9 pb-24" style={{ width: initial.scene === 'popup' ? `calc(${vars.layout.screen.width} - ${vars.space['32']} - ${vars.space['12']})` : vars.layout.screen.width, maxWidth: '100%' }}>
    <CouponCard {...initial} selected={selected} button={button} scopeExpanded={scopeOpen}
      scopeDetails={initial.scopeDetails}
      expanded={initial.expanded || (claimed && initial.button === 'expand')}
      onSelect={({ checked }) => perform(actions.onSelect, () => setSelected(checked))}
      onScopeChange={!initial.scopeDetails || actions.onScopePress ? undefined : ({ expanded }) => perform(actions.onScopeChange, () => setScopeOpen(expanded))}
      onScopePress={actions.onScopePress && (() => perform(actions.onScopePress, () => setScopeOpen(!scopeOpen)))}
      onUsePress={() => perform(actions.onUsePress, () => setShowProducts(!showProducts))}
      onButtonPress={initial.button === 'none' ? undefined : () => perform(actions.onButtonPress, () => {
        if (button === 'claim' || button === 'expand') setClaimed(true)
        else setShowProducts(!showProducts)
      })} />
    {showProducts && <div className="mt-9 rounded-6 bg-card p-12"><p className="type-header-14 text-primary">适用商品</p><p className="mt-6 type-paragraph-12 text-secondary">正大鲜鸡蛋 · 简爱原味酸奶 · 每日鲜牛奶</p></div>}
  </div></DeviceProvider>
}
function preset(name: string): CouponCardProps {
  return couponCardContract.props.parse(couponCardContract.variants?.find((variant) => variant.name === name)?.props)
}
export const demos: Demo[] = [
  { name: 'regular-use', label: '普通券·去使用', render: () => <CouponDemo initial={preset('regular-use')} onScopePress={({ commit }) => commit()} /> },
  { name: 'regular-claim', label: '普通券·待领取', render: () => <CouponDemo initial={preset('regular-claim')} onButtonPress={({ commit }) => commit()} /> },
  { name: 'member-use', label: '会员券·去使用', render: () => <CouponDemo initial={preset('member-use')} /> },
  { name: 'member-expanded', label: '会员券·已膨胀', render: () => <CouponDemo initial={preset('member-expanded')} /> },
  { name: 'discount', label: '折扣券', render: () => <CouponDemo initial={preset('discount')} /> },
  { name: 'gift', label: '赠品券', render: () => <CouponDemo initial={preset('gift')} /> },
  { name: 'delivery', label: '配送券', render: () => <CouponDemo initial={preset('delivery')} /> },
  { name: 'exchange', label: '兑换券', render: () => <CouponDemo initial={preset('exchange')} /> },
  { name: 'packaging', label: '包装券', render: () => <CouponDemo initial={preset('packaging')} /> },
  { name: 'hidden', label: '隐藏面额', render: () => <CouponDemo initial={preset('hidden')} /> },
  { name: 'stackable', label: '可叠加·常规粉', render: () => <CouponDemo initial={preset('stackable')} /> },
  { name: 'multiple', label: '多张券·常规粉', render: () => <CouponDemo initial={preset('multiple')} /> },
  { name: 'member-stackable', label: '可叠加·会员金', render: () => <CouponDemo initial={preset('member-stackable')} /> },
  { name: 'member-multiple', label: '多张券·会员金', render: () => <CouponDemo initial={preset('member-multiple')} /> },
  { name: 'scope-expanded', label: '使用范围展开', render: () => <CouponDemo initial={preset('scope-expanded')} onScopeChange={({ commit }) => commit()} /> },
  { name: 'large-text', label: '大字版', render: () => <CouponDemo initial={preset('large-text')} /> },
  { name: 'member-expand', label: '会员券·待膨胀', render: () => <CouponDemo initial={preset('member-expand')} onUsePress={({ commit }) => commit()} /> },
  { name: 'used', label: '已使用', render: () => <CouponDemo initial={preset('used')} /> },
  { name: 'expired', label: '已失效', render: () => <CouponDemo initial={preset('expired')} /> },
  { name: 'voided', label: '已作废', render: () => <CouponDemo initial={preset('voided')} /> },
  { name: 'display-only', label: '纯展示·无按钮', render: () => <CouponDemo initial={preset('display-only')} /> },
  { name: 'long-content', label: '长标题与三位金额', render: () => <CouponDemo initial={preset('long-content')} /> },
  { name: 'amount-fit-medium', label: '金额·宽度不足尝试32', render: () => <CouponDemo initial={preset('amount-fit-medium')} /> },
  { name: 'amount-fit-small', label: '金额·宽度不足尝试28', render: () => <CouponDemo initial={preset('amount-fit-small')} /> },
  { name: 'popup-regular', label: '首页弹窗·普通券', render: () => <CouponDemo initial={preset('popup-regular')} /> },
  { name: 'popup-member', label: '首页弹窗·会员券', render: () => <CouponDemo initial={preset('popup-member')} /> },
  { name: 'checkout', label: '提单·选券', render: () => <CouponDemo initial={preset('checkout')} onSelect={({ commit }) => commit()} /> },
  { name: 'checkout-unavailable', label: '提单·时段不可用', render: () => <CouponDemo initial={preset('checkout-unavailable')} /> },
  { name: 'gather', label: '凑单页紧凑券', render: () => <CouponDemo initial={preset('gather')} /> },
]
