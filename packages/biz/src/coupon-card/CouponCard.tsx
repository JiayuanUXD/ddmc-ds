import { useId, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { SelectButtonOption } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { couponCardMeta } from './coupon-card.meta.js'
import type { CouponCardProps } from './coupon-card.types.js'
import { couponAppearance, CouponValue, CouponInfo, CouponActions, CouponScope, CouponCorner, CouponStack, CouponStatusStamp, CouponCheckoutCorners, CouponDetails } from './parts.js'

export type { CouponCardProps, CouponCardType, CouponCardButton, CouponCardKind } from './coupon-card.types.js'

/** 子元素负责展示，整券负责布局与展开状态；资格、领取及选择结果由调用方提供。 */
export function CouponCard(props: CouponCardProps) {
  const { scope, scopeDetails, scopeExpanded, defaultScopeExpanded = false, onScopeChange, onScopePress, button = 'use', selected = false, onSelect, status = 'available', className } = props
  const [internalExpanded, setExpanded] = useState(defaultScopeExpanded)
  const detailsId = useId()
  const open = scopeExpanded ?? internalExpanded
  const a = couponAppearance(props)
  const showScope = !!scope && !a.popup
  const showAction = !a.inactive && !a.checkout && button !== 'none'
  const dualActions = showAction && button === 'expand'
  const reserveAction = showAction || status !== 'available' || a.checkout
  const inlineDetails = !!scopeDetails && !!onScopeChange
  const toggleScope = inlineDetails ? () => {
    if (scopeExpanded === undefined) setExpanded(!open)
    onScopeChange?.({ expanded: !open })
  } : onScopePress
  const radius = vars.radius.card

  return (
    <div {...componentMarkers(couponCardMeta)} data-ddmc-theme-support="light-only" data-theme="light" className={['w-full min-w-0', className].filter(Boolean).join(' ')}>
      <div className="relative" style={{ borderRadius: radius, backgroundColor: a.checkout && props.unavailableReason ? vars.couponCard.checkoutUnavailableBg : vars.couponCard.detailBg }}>
        <div data-part="coupon-body" className="relative flex w-full items-stretch bg-card" style={{ borderRadius: radius }}>
          <CouponValue {...props} appearance={a} />
          <div data-part="coupon-content" className={[a.popup ? 'relative flex min-w-0 flex-1' : 'relative flex min-w-0 flex-1 flex-col', a.popup ? 'items-center gap-9 bg-card px-9' : 'justify-center bg-card px-9'].join(' ')} style={{ borderTopRightRadius: radius, borderBottomRightRadius: radius }}>
            <div className={showScope ? 'w-full min-w-0 pt-5' : a.popup ? 'min-w-0 flex-1' : 'w-full min-w-0'} style={{ minHeight: showScope ? vars.couponCard.contentMinHeight : undefined, paddingRight: reserveAction && !a.popup ? 'calc(' + vars.couponCard.actionWidth + ' + ' + vars.space['6'] + ')' : undefined }}>
              <CouponInfo {...props} appearance={a} />
            </div>
            {showScope && <CouponScope scope={scope!} open={open} detailsId={detailsId} hasDetails={!!scopeDetails} reserveAction={reserveAction} compactArrowHit={dualActions} large={a.large} checkout={a.checkout} inactive={a.inactive} onPress={toggleScope} />}
            {(showAction || status !== 'available' || (a.checkout && !a.inactive)) && <div data-part="coupon-control" className={[a.popup ? 'relative shrink-0' : 'absolute', a.popup ? '' : 'right-9'].join(' ')}
              style={{ top: a.popup ? undefined : showScope && !dualActions ? 'calc(50% - ' + vars.size['0-5'] + ')' : '50%', transform: a.popup ? undefined : 'translateY(-50%)' }}>
              {showAction && <CouponActions appearance={a} button={button} onButtonPress={props.onButtonPress} onUsePress={props.onUsePress} />}
              {a.checkout && !a.inactive && <SelectButtonOption selectionMode="multiple" state={selected ? 'selected' : 'unselected'} type="default" aria-label={'选择' + props.title} onPress={onSelect && (() => onSelect({ checked: !selected }))} className="hit-area-min relative" />}
              <CouponStatusStamp status={status} />
            </div>}
          </div>
          {!a.popup && <CouponCorner {...props} appearance={a} />}
          {a.checkout && <CouponCheckoutCorners {...props} />}
          <span aria-hidden className="pointer-events-none absolute inset-0" style={{ borderRadius: radius, boxShadow: 'inset 0 0 0 ' + vars.size['0-5'] + ' ' + a.border }} />
        </div>
        {showScope && open && scopeDetails && <CouponDetails id={detailsId} details={scopeDetails} />}
        {a.checkout && props.unavailableReason && <p data-part="coupon-unavailable-reason" className="rounded-b-card px-12 py-6 type-paragraph-11 text-price">{props.unavailableReason}</p>}
      </div>
      {(props.count ?? 0) > 1 && !a.popup && !a.checkout && <CouponStack />}
    </div>
  )
}
