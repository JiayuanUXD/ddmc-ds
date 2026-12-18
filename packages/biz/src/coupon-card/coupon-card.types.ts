export type CouponCardType = 'member' | 'regular'
export type CouponCardButton = 'use' | 'claim' | 'expand' | 'none'
export type CouponCardKind = 'reduction' | 'discount' | 'gift' | 'delivery' | 'exchange' | 'packaging' | 'hidden'
export interface CouponCardProps {
  type?: CouponCardType
  kind?: CouponCardKind
  scene?: 'standard' | 'popup' | 'checkout' | 'gather'
  status?: 'available' | 'used' | 'expired' | 'voided'
  textSize?: 'default' | 'large'
  amount: string
  threshold: string
  title: string
  memberBadge?: boolean
  remainingHint?: string
  expiry: string
  note?: string
  paymentLabel?: string
  scope?: string
  scopeDetails?: string
  scopeExpanded?: boolean
  defaultScopeExpanded?: boolean
  onScopeChange?: (payload: { expanded: boolean }) => void
  button?: CouponCardButton
  expanded?: boolean
  stackable?: boolean
  count?: number
  selected?: boolean
  onSelect?: (payload: { checked: boolean }) => void
  unavailableReason?: string
  bestOffer?: boolean
  shippingOnly?: boolean
  onUsePress?: () => void
  onButtonPress?: () => void
  onScopePress?: () => void
  className?: string
}
