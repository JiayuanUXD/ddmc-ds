import { couponSelection, summarizeCoupons, selectCoupon } from '../coupon-model.js'
import { vars } from '@ddmc-ds/tokens'
import { CouponCard } from '@ddmc-ds/biz'
import { Button } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { couponListDef } from './coupon-list.contract.js'

export const couponListBlock = defineBlock({
  ...couponListDef,
  render: (props, ctx) => {
    // final-fix D4：claim/use/scopePress 未绑定时不传对应回调——CouponCard 的按钮/使用范围行都是
    // OptionalPressable-based，回调缺席时自己会渲染成不可交互元素（P1-R11）。
    const claim = ctx.handler('claim')
    const use = ctx.handler('use')
    const scopePress = ctx.handler('scopePress')
    const select = ctx.handler('select')
    const recommendedSelect = ctx.handler('recommendedSelect')
    const scopeChange = ctx.handler('scopeChange')
    if (props.scene === 'details') return <div className="px-18 pt-15 pb-6">{props.coupons.map(coupon => <p key={coupon.id} data-part="coupon-rule-content" className="whitespace-pre-line type-paragraph-14 text-secondary">{coupon.scopeDetails}</p>)}</div>
    const checkout = props.scene === 'checkout'
    const groupKey = (kind?: string) => kind === 'delivery' || kind === 'packaging' ? kind : 'goods'
    const selectionItems = checkout ? props.coupons.map(coupon => ({ ...coupon, selectionGroup: coupon.selectionGroup ?? groupKey(coupon.kind) })) : props.coupons
    const totals = summarizeCoupons(selectionItems, couponSelection(selectionItems, props.selectedIds ?? []).selectedIds, checkout)
    const recommended = couponSelection(selectionItems, props.recommendedIds ?? [], props.subtotalBeforeCoupons, checkout)
    const maximum = !!recommended.selectedIds.length && recommended.selectedIds.length === totals.ids.length && recommended.selectedIds.every(id => totals.ids.includes(id))
    const coupons = checkout && props.grouped ? ['goods', 'delivery', 'packaging'].flatMap(key => props.coupons.filter(coupon => groupKey(coupon.kind) === key)) : props.coupons
    return (
      <div>
        {checkout && props.grouped && <div role="status" data-part="coupon-selection-summary" className="flex items-center justify-between gap-9 px-10 py-8 type-standard-14 text-secondary" style={{ minHeight: 'calc(' + vars.size['20'] + ' * 2)' }}>
          <p className="min-w-0 flex-1">{maximum ? '已选中最大优惠，' : ''}{totals.ids.length > 0 ? <>使用{totals.groups.map((group, index) => <span key={group.key}>{index > 0 ? '、' : ''}{group.label}<span className="type-header-14 text-primary">{group.count}</span>张</span>)}{totals.groups.some(group => group.key === 'goods') && <>，共抵扣<span className="text-price">¥{totals.total}</span></>}</> : '请选择优惠券'}</p>
          {!maximum && recommended.selectedIds.length > 0 && <Button size="inline-small" gradient="gradient.promo-red" className="shrink-0" onPress={recommendedSelect && (() => recommendedSelect(recommended))}>使用最大优惠</Button>}
        </div>}
      <div className={checkout ? 'p-9 pb-24' : 'px-9 pb-9'}>
        <div className={checkout ? 'mb-12 flex items-center gap-6' : 'mb-6'}><p className={checkout ? 'type-header-16 text-primary' : 'type-header-14 text-primary'}>{props.title}</p>{checkout && <span className="type-standard-14 text-secondary">{props.coupons.length}张</span>}</div>
        {!checkout && props.subtitle && <p className="mb-9 type-paragraph-12 text-secondary">{props.subtitle}</p>}
        <div className="flex flex-col gap-9">
          {coupons.map((coupon, index) => {
            const { id, saving: _saving, selectionGroup: _group, ...cardProps } = coupon
            const claimedIds = props.claimedIds ?? []
            const claimed = claimedIds.includes(id)
            // 接手 T8（T7 评审 Minor 2）：按钮实际显示「去使用」（CouponCard 默认 button 就是 use，或已领取）时发 use，否则发 claim
            const isUse = claimed || (cardProps.button ?? 'use') === 'use'
            const onButtonPress = isUse
              ? use && (() => use({ couponId: id }))
              : claim && (() => claim({ couponId: id, claimedIds: [...new Set([...claimedIds, id])] }))
            // onScopePress 总是传（未绑定时是 undefined）：CouponCard 内部只在 scope 有值时才渲染
            // 这一行（P1-R11 规则 a），这里不需要重复判断一遍 scope 是否存在。
            return (
              <div key={id}>
              {props.grouped && (index === 0 || groupKey(coupon.kind) !== groupKey(coupons[index - 1]?.kind)) && <p className="mb-9 flex items-center gap-6 type-header-14 text-primary" style={{ marginTop: index > 0 ? vars.space['3'] : undefined }}>{groupKey(coupon.kind) === 'delivery' ? '配送券' : groupKey(coupon.kind) === 'packaging' ? '包装券' : '商品券'}<span className="type-standard-14 text-secondary">可选{new Set(selectionItems.filter(item => groupKey(item.kind) === groupKey(coupon.kind)).map(item => JSON.stringify([item.selectionGroup, !!item.stackable]))).size}张</span></p>}
              <CouponCard
                {...cardProps}
                scene={checkout ? 'checkout' : cardProps.scene}
                // 接手 T7：已领的券按钮显示为「去使用」；claim 载荷带点击之后完整的 claimedIds
                {...(claimed ? { button: 'use' as const, expanded: cardProps.expanded || cardProps.button === 'expand' } : {})}
                selected={props.selectedIds ? totals.ids.includes(id) : cardProps.selected}
                onSelect={select && (({ checked }) => {
                  select(selectCoupon(selectionItems, props.selectedIds ?? [], id, checked, props.subtotalBeforeCoupons, checkout))
                })}
                scopeExpanded={props.expandedScopeIds ? props.expandedScopeIds.includes(id) : cardProps.scopeExpanded}
                onScopeChange={scopeChange && (({ expanded }) => scopeChange({
                  couponId: id, expanded,
                  expandedScopeIds: expanded
                    ? [...new Set([...(props.expandedScopeIds ?? []), id])]
                    : (props.expandedScopeIds ?? []).filter(candidate => candidate !== id),
                }))}
                onUsePress={use && (() => use({ couponId: id }))}
                onButtonPress={onButtonPress}
                onScopePress={scopePress && (() => scopePress({ couponId: id }))}
              />
              </div>
            )
          })}
        </div>
      </div>
      </div>
    )
  },
})
