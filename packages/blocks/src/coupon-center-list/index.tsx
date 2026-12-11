import { CouponCard, type CouponCardKind } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { couponCenterListDef } from './coupon-center-list.contract.js'
const textKinds: Record<string, CouponCardKind> = { '兑换券': 'exchange', '赠品券': 'gift', '配送券': 'delivery', '包装券': 'packaging' }
export const couponCenterListBlock = defineBlock({
  ...couponCenterListDef,
  render: (props, ctx) => {
    const use = ctx.handler('usePress'), expand = ctx.handler('expandPress'), scope = ctx.handler('scopeChange')
    const items = props.items.filter(item => item.status === props.activeTab && (!props.historyTab || item.actionMode === props.historyTab))
    return <div className="flex flex-col gap-9 bg-page px-9 pt-9 pb-16">{items.map((item, index) => <div key={item.id}>
      {props.grouped && (index === 0 || items[index-1]?.faceValue !== item.faceValue && ['配送券', '包装券'].includes(item.faceValue)) && <p className="mb-6 type-header-12 text-secondary">{item.faceValue === '配送券' ? '配送券' : item.faceValue === '包装券' ? '包装券' : '商品券'}</p>}
      <CouponCard
      type={item.memberBadge ? 'member' : 'regular'} memberBadge={item.memberBadge}
      kind={item.faceType === 'discount' ? 'discount' : item.faceType === 'brand' ? 'hidden' : textKinds[item.faceValue] ?? 'reduction'}
      amount={item.faceValue} threshold={item.threshold ?? ''} title={item.title} expiry={item.urgent ? '' : item.expiry} remainingHint={item.urgent ? item.expiry : undefined}
      scope={item.scope} scopeDetails={item.scopeDetails}
      scopeExpanded={props.expandedScopeIds ? props.expandedScopeIds.includes(item.id) : undefined}
      onScopeChange={scope && (({ expanded }) => scope({
        id: item.id, expanded,
        expandedScopeIds: expanded
          ? [...new Set([...(props.expandedScopeIds ?? []), item.id])]
          : (props.expandedScopeIds ?? []).filter(id => id !== item.id),
      }))}
      expanded={item.expanded} note={item.expandHint}
      status={item.status === 'history' ? item.actionMode === 'used' ? 'used' : 'expired' : 'available'}
      stackable={item.stackable ?? item.cornerTag === '可叠加'} count={item.count ?? (item.cornerTag?.includes('张') ? Number.parseInt(item.cornerTag) : undefined)}
      button={item.actionMode === 'expand' ? 'expand' : 'use'}
      onUsePress={use && (() => use({ id: item.id }))}
      onButtonPress={item.actionMode === 'expand' ? expand && (() => expand({ id: item.id })) : use && (() => use({ id: item.id }))}
    /></div>)}{props.endLogo && <div className="flex justify-center pt-12 pb-32"><img src={props.endLogo} alt="叮咚买菜" className="h-30 w-auto" /></div>}</div>
  },
})
export default couponCenterListBlock
