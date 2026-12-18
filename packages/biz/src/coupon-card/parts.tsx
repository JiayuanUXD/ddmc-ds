import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable, Tag } from '@ddmc-ds/ui'
import type { CouponCardProps } from './coupon-card.types.js'
import { CouponAmount } from './CouponAmount.js'
import expandArrow from './assets/expand-arrow.svg'
import greenCardBadge from './assets/green-card-badge.svg'
import hiddenValue from './assets/hidden-value.svg'
import expandedStamp from './assets/stamp-expanded.webp'
import usedStamp from './assets/stamp-used.webp'
import expiredStamp from './assets/stamp-expired.webp'
import voidedStamp from './assets/stamp-voided.webp'
import shippingCorner from './assets/shipping-corner.webp'
import inactiveMemberBadge from './assets/member-inactive.svg'
import checkoutMemberBadge from './assets/checkout-member.svg'
import bestOfferLeft from './assets/best-offer-left.svg'
import bestOfferRight from './assets/best-offer-right.svg'

// 仅供整券与审阅入口复用的内部零件，不独立注册为业务组件。
export function couponAppearance(props: Pick<CouponCardProps, 'type' | 'status' | 'unavailableReason' | 'scene' | 'textSize'>) {
  const member = props.type === 'member'
  const inactive = (props.status ?? 'available') !== 'available' || !!props.unavailableReason
  const checkout = props.scene === 'checkout'
  return {
    member, inactive, checkout, gather: props.scene === 'gather', popup: props.scene === 'popup', large: props.textSize === 'large',
    accent: inactive ? vars.color.text.disabled : member ? vars.couponCard.memberAccent : vars.color.price.default,
    border: inactive ? (checkout ? vars.color.border.default : vars.couponCard.inactiveBorder) : member ? (checkout ? vars.couponCard.memberDivider : vars.couponCard.memberBorder) : vars.couponCard.regularBorder,
    divider: inactive ? vars.color.border.divider : member ? (checkout ? vars.couponCard.checkoutMemberDivider : vars.couponCard.memberDivider) : vars.couponCard.regularBorder,
  }
}
export type CouponAppearance = ReturnType<typeof couponAppearance>

export function CouponValue({ appearance: a, amount, threshold, kind = 'reduction', expanded }: Pick<CouponCardProps, 'amount' | 'threshold' | 'kind' | 'expanded'> & { appearance: CouponAppearance }) {
  const labels = { gift: '赠品券', delivery: '配送券', exchange: '兑换券', packaging: '包装券' }
  const style: CSSProperties = {
    width: a.popup && kind !== 'hidden' ? 'calc(' + vars.size['44'] + ' * 2)' : vars.couponCard.amountWidth,
    minHeight: a.gather ? vars.couponCard.gatherHeight : a.popup ? vars.couponCard.popupHeight : vars.couponCard.panelMinHeight,
    color: a.accent,
    backgroundColor: a.inactive ? vars.couponCard.inactiveBg : undefined,
    backgroundImage: a.inactive ? undefined : a.member ? vars.couponCard.memberBg : vars.couponCard.regularBg,
    borderRight: vars.size['0-5'] + ' ' + 'dashed' + ' ' + a.divider,
    borderTopLeftRadius: vars.radius.card,
    borderBottomLeftRadius: vars.radius.card,
  }
  return (
    <div data-part="coupon-value" className={['relative flex shrink-0 flex-col items-center justify-center overflow-hidden text-center', 'gap-3 px-9 py-6'].join(' ')} style={style}>
      {kind === 'hidden'
        ? <img src={hiddenValue} alt="叮咚买菜" className={a.inactive ? 'w-full grayscale' : 'w-full'} style={{ height: vars.couponCard.logoHeight, opacity: a.inactive ? vars.opacity.disabled : undefined }} />
        : kind === 'reduction' || kind === 'discount'
          ? <CouponAmount amount={amount} kind={kind} />
          : <span className="type-header-24 whitespace-nowrap">{labels[kind]}</span>}
      {kind !== 'hidden' && <p className={a.large ? 'type-standard-12' : 'type-standard-11'}>{threshold}</p>}
      {expanded && a.member && <span className="pointer-events-none absolute right-0 top-0 overflow-hidden" style={{ width: 'calc(' + vars.couponCard.stampFrameSize + ' - ' + vars.space['6'] + ')', height: 'calc(' + vars.couponCard.stampFrameSize + ' - ' + vars.space['12'] + ')' }}>
        <CouponStatusStamp status="expanded" className="absolute -top-12 left-0" />
      </span>}
    </div>
  )
}

export function CouponInfo({ appearance: a, title, memberBadge, remainingHint, expiry, note, unavailableReason, paymentLabel }: Pick<CouponCardProps, 'title' | 'memberBadge' | 'scope' | 'remainingHint' | 'expiry' | 'note' | 'unavailableReason' | 'paymentLabel'> & { appearance: CouponAppearance }) {
  return <div data-part="coupon-info" className="min-w-0 py-15">
    <div className="flex items-start gap-3">
      {a.member && memberBadge && <img src={a.checkout ? (a.inactive ? inactiveMemberBadge : checkoutMemberBadge) : a.inactive ? inactiveMemberBadge : greenCardBadge} alt="绿卡" className={['size-18 shrink-0', !a.large ? '-my-1' : ''].join(' ')} />}
      <p data-part="coupon-title" className={['min-w-0 flex-1 whitespace-normal break-words', a.inactive ? (a.checkout ? 'text-disabled' : 'text-disabled') : 'text-primary', a.large ? 'type-header-16' : 'type-header-14'].join(' ')}>{title}</p>
    </div>
    <p className={['mt-6 break-words', a.inactive ? 'text-disabled' : a.checkout ? 'text-tertiary' : 'text-secondary', a.large ? 'type-standard-12' : 'type-standard-11'].join(' ')}>
      {remainingHint && !a.inactive && <span className="text-price" style={{ font: vars.couponCard.hintText }}>{remainingHint}{' '}</span>}{expiry}
    </p>
    {paymentLabel && <div className="pt-6"><Tag size="20" tone={{ bg: 'color.status.info-subtle', text: 'color.status.info', border: 'color.status.info-border' }}>{paymentLabel}</Tag></div>}
    {note && <p className="mt-6 type-standard-11" style={{ color: a.accent }}>{note}</p>}
    {unavailableReason && !a.checkout && <p className="mt-6 type-standard-11 text-brand">{unavailableReason}</p>}
  </div>
}

export function CouponAction({ appearance: a, button = 'use', onButtonPress, hitDirection }: Pick<CouponCardProps, 'button' | 'onButtonPress'> & { appearance: CouponAppearance; hitDirection?: 'up' | 'down' }) {
  return <span data-part="coupon-action" className="relative inline-flex shrink-0" style={{ minWidth: a.popup ? undefined : vars.couponCard.actionWidth }}>
    <Button fullWidth={!a.popup} size={a.large ? 'coupon-large' : 'coupon'}
      className={hitDirection === 'up' ? a.large ? 'before:-translate-y-8' : 'before:-translate-y-9' : hitDirection === 'down' ? a.large ? 'before:translate-y-8 before:w-44' : 'before:translate-y-9 before:w-44' : undefined}
      gradient={button === 'expand' ? 'coupon-card.expand-bg' : a.member && button === 'use' ? 'coupon-card.member-button-bg' : 'coupon-card.cta-bg'}
      textColor={a.member && button === 'use' ? 'coupon-card.member-use-text' : 'color.text.inverse'}
      onPress={onButtonPress} iconRight={button === 'use' && !a.popup ? <Icon name="Right 2" size={12} /> : undefined}>
      {button === 'use' ? '去使用' : button === 'claim' ? '立即领取' : '立即膨胀'}
    </Button>
    {button === 'expand' && <img src={expandArrow} alt="" className="pointer-events-none absolute top-4" style={{ left: vars.couponCard.expandArrowLeft, width: vars.couponCard.expandArrowWidth, height: vars.couponCard.expandArrowHeight }} />}
  </span>
}

/** 视觉间距按稿为6px；上按钮热区向上扩、下按钮向下扩，保持44px且互不覆盖。 */
export function CouponActions({ appearance, button = 'use', onButtonPress, onUsePress }: Pick<CouponCardProps, 'button' | 'onButtonPress' | 'onUsePress'> & { appearance: CouponAppearance }) {
  if (button !== 'expand') return <CouponAction appearance={appearance} button={button} onButtonPress={onButtonPress} />
  return <div data-part="coupon-actions" className="flex flex-col gap-6">
    <CouponAction appearance={appearance} button="expand" onButtonPress={onButtonPress} hitDirection="up" />
    <CouponAction appearance={appearance} button="use" onButtonPress={onUsePress} hitDirection="down" />
  </div>
}

export function CouponScope({ scope, open, detailsId, hasDetails, reserveAction, large, onPress, checkout, inactive, compactArrowHit }: { scope: string; open: boolean; detailsId: string; hasDetails: boolean; reserveAction: boolean; large: boolean; onPress?: () => void; checkout?: boolean; inactive?: boolean; compactArrowHit?: boolean }) {
  return <OptionalPressable data-part="coupon-scope" onPress={onPress} aria-expanded={onPress && hasDetails ? open : undefined} aria-controls={onPress && hasDetails ? detailsId : undefined}
    className={'relative flex w-full items-center justify-between gap-3 py-6 text-left ' + (checkout || inactive ? 'text-disabled' : 'text-tertiary')} style={{ minHeight: large ? 'calc(' + vars.size['24'] + ' + ' + vars.size['2'] + ')' : vars.size['28'] }}>
    <span aria-hidden data-part="coupon-scope-divider" className="pointer-events-none absolute inset-x-0 top-0" style={{ borderTop: vars.size['0-5'] + ' dashed ' + vars.couponCard.divider }} />
    {onPress && <>
      <span aria-hidden data-part="coupon-scope-hit-label" className="absolute left-0" style={{ top: 'calc(50% - ' + vars.size['44'] + ' / 2)', height: vars.size['44'], right: reserveAction ? 'calc(' + vars.couponCard.actionWidth + ' + ' + vars.space['6'] + ')' : 0 }} />
      {reserveAction && !compactArrowHit && <span aria-hidden data-part="coupon-scope-hit-arrow" className="absolute -right-16 top-1 z-sticky size-44" />}
    </>}
    <span className={['min-w-0 flex-1 truncate', large ? 'type-standard-12' : 'type-paragraph-11'].join(' ')}>{open && hasDetails ? '详细信息' : scope}</span>
    <Icon name={open && hasDetails ? 'Up 2' : 'Down 2'} size={12} />
  </OptionalPressable>
}

export function CouponCorner({ appearance: a, stackable, count }: Pick<CouponCardProps, 'stackable' | 'count'> & { appearance: CouponAppearance }) {
  if (!stackable && (count ?? 0) <= 1) return null
  return <span data-part="coupon-corner" className="pointer-events-none absolute right-0 top-0 px-9 py-3 type-standard-11"
    style={{ color: a.accent, backgroundColor: a.inactive ? vars.couponCard.stackBg : a.member ? vars.promoBar.goldChipBg : vars.couponCard.regularCornerBg, borderTopRightRadius: vars.radius.card, borderBottomLeftRadius: vars.radius['6'] }}>
    {stackable ? '可叠加' : <><span className="type-header-11">{count}{' '}</span>张</>}
  </span>
}

export function CouponStatusStamp({ status, className }: { status: NonNullable<CouponCardProps['status']> | 'expanded'; className?: string }) {
  if (status === 'available') return null
  const images = { expanded: expandedStamp, used: usedStamp, expired: expiredStamp, voided: voidedStamp }
  const labels = { expanded: '已膨胀', used: '已使用', expired: '已失效', voided: '已作废' }
  return <img data-part="coupon-status-stamp" src={images[status]} alt={labels[status]} className={className} style={{ width: vars.couponCard.stampFrameSize, height: vars.couponCard.stampFrameSize }} />
}

export function CouponStack() {
  const layer = { backgroundColor: vars.couponCard.stackBg, boxShadow: vars.couponCard.stackShadow }
  return <div data-part="coupon-stack" aria-hidden className="pointer-events-none px-12"><div className="relative z-sticky h-5 rounded-b-9" style={layer} /><div className="mx-6 h-4 rounded-b-9" style={layer} /></div>
}

export function CouponCheckoutCorners({ bestOffer, shippingOnly }: Pick<CouponCardProps, 'bestOffer' | 'shippingOnly' | 'stackable'>) {
  return <>
    {bestOffer && <span data-part="coupon-best-offer" className="pointer-events-none absolute left-0 top-0 flex items-start overflow-hidden rounded-tl-card">
      <img src={bestOfferLeft} alt="" className="block shrink-0" />
      <span className="flex h-20 items-center pb-2 pt-3 type-standard-11 text-inverse" style={{ backgroundImage: vars.couponCard.checkoutBestOfferBg }}>本单最优</span>
      <img src={bestOfferRight} alt="" className="block shrink-0" />
    </span>}
    {shippingOnly && <img src={shippingCorner} alt="仅限免减运费" className="pointer-events-none absolute right-0 top-0" style={{ width: vars.couponCard.stampFrameSize, height: vars.couponCard.stampFrameSize }} />}
  </>
}

export function CouponDetails({ id, details }: { id: string; details: string }) {
  return <p id={id} data-part="coupon-details" className="whitespace-pre-line rounded-b-card px-12 py-6 type-paragraph-11 text-secondary" style={{ backgroundColor: vars.couponCard.detailBg }}>{details}</p>
}
