import type { LegacyPriceProps, PriceProps, PriceSize } from './price.types.js'
export type { PriceProps, PriceSize } from './price.types.js'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import type { CSSProperties } from 'react'
import memberLarge from './assets/member-large.svg'
import memberSmall from './assets/member-small.svg'
import memberCart from './assets/member-cart.svg'
import memberEstimate from './assets/member-estimate.svg'
import './price.css'
import { memberMarkLayers } from './layers.js'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { priceMeta } from './price.meta.js'

/**
 * 按小数点拆分价格：整数部分不含小数点，小数部分保留前导的点（如 ".76"）。
 * 没有小数点时小数部分为空字符串。不做补零/截断
 * （`"9.9"` → `["9", ".9"]`，不是 `["9", ".90"]`）。
 */
export function splitPrice(value: string): [string, string] {
  const i = value.indexOf('.')
  return i < 0 ? [value, ''] : [value.slice(0, i), value.slice(i)]
}

const markers = componentMarkers(priceMeta)

function MemberMark({ size, estimated = false }: { size: PriceSize; estimated?: boolean }) {
  const variant = size === 'compact' ? 'small' : size === 'cart' ? 'cart' : estimated && size === 'detail' ? 'estimate' : 'large'
  return <span aria-hidden className={`ddmc-price-member ddmc-price-member-${variant}`}><img alt="" className="max-w-none" style={memberMarkLayers[variant]} src={variant === 'small' ? memberSmall : variant === 'cart' ? memberCart : variant === 'estimate' ? memberEstimate : memberLarge} /></span>
}

/** 纯展示价格，不计算优惠金额；业务方提供各类价格字符串。 */
export function Price(props: PriceProps) {
  const { value, unit, extra, size = 'detail', layout = 'inline', tone = 'default', originalPrice, regularPrice, memberPrice, prefix, prefixStyle = 'text', estimate, estimatedValue, extraPlacement = 'inline', onEstimatePress, className } = props
  if (!props.size && !props.layout && !props.tone && !originalPrice && !regularPrice && !memberPrice && !prefix && !estimate && !estimatedValue && !props.extraPlacement) return <LegacyPrice {...props} />
  const detail = size === 'detail'
  const compact = size === 'compact'
  const cart = size === 'cart'
  const settle = size === 'settle'
  const [integer, decimal] = splitPrice(value)
  const color = tone === 'unavailable' ? vars.price.unavailableText : tone === 'member' ? vars.color.price.member : tone === 'secondary' ? vars.color.text.tertiary : vars.color.price.default
  const stacked = layout === 'stacked'
  const cardPriceBaseline = size === 'card' && tone === 'default' && Boolean(originalPrice) && !regularPrice && !prefix && !estimate && ((layout === 'inline' && !memberPrice) || (stacked && Boolean(memberPrice)))
  const cardInlineExtra = size === 'card' && layout === 'inline' && tone === 'default' && extraPlacement === 'inline' && !unit && !originalPrice && !regularPrice && !memberPrice && !prefix && !estimate
  const cardMemberExtra = size === 'card' && tone === 'member' && Boolean(extra) && extraPlacement === 'inline' && !unit && !prefix && !estimate
  const cardTextPrefix = size === 'card' && Boolean(prefix) && prefixStyle === 'text' && !estimate
  const mainRowClass = cardPriceBaseline ? 'inline-flex items-baseline' : cardMemberExtra ? 'inline-flex items-center' : 'inline-flex items-end'
  const contentClass = cardTextPrefix ? 'inline-flex items-center' : mainRowClass
  const secondaryFont = detail ? vars.text.price['16'] : compact ? vars.price.compactSecondaryText : vars.text.price['12Medium']
  const minorClass = detail ? 'type-standard-14' : compact ? 'type-standard-10' : 'type-standard-11'
  const labelClass = detail ? 'type-header-12' : compact ? 'type-header-10' : 'type-header-11'
  const auxStyle: CSSProperties = { paddingBottom: detail ? vars.space['5'] : undefined }
  const prefixNode = prefix && (cardTextPrefix
    ? <span data-part="prefix" className="inline-flex items-center justify-center" style={{ paddingTop: vars.space['4'], color }}><span data-part="prefix-text" className={labelClass}>{prefix}</span></span>
    : <span data-part="prefix" className={prefixStyle === 'badge' ? 'ddmc-price-label-badge type-header-10' : labelClass} style={prefixStyle === 'badge' ? undefined : { color, paddingBottom: detail ? vars.space['6'] : undefined }}><span style={prefixStyle === 'badge' ? { opacity: vars.price.labelOpacity } : undefined}>{prefix}</span></span>)
  const partFont = detail && (prefix || estimate) ? vars.price.detailEmphasisPartText : undefined
  const contentGap = prefix ? (cardTextPrefix ? vars.space['1'] : detail || prefixStyle === 'badge' ? vars.space['3'] : undefined) : !detail && !compact && !cart && estimate ? vars.space['3'] : undefined
  const amount = <span data-part="amount" className="inline-flex shrink-0 items-baseline" style={{ color }}>
    {tone === 'member' && <span className="sr-only">绿卡价</span>}
    <span data-part="symbol" className={detail ? 'type-price-16' : compact ? 'type-price-10' : cart ? 'type-price-16' : 'type-price-14 text-center'} style={{ width: size === 'card' ? vars.size['8'] : undefined, font: settle?vars.price.settleSymbolText:partFont }}>¥</span>
    <span data-part="value" className={detail ? 'type-price-28' : compact ? (estimate ? 'type-price-12' : tone === 'member' ? undefined : 'type-price-14-tight') : cart ? 'type-price-16' : 'type-price-20'} style={compact && tone === 'member' && !estimate ? { font: vars.text.price['14Tight'] } : settle?{font:vars.price.settleText}:undefined}>{compact || cart || settle ? value : integer}</span>
    {!compact && !cart && !settle && <span className="inline-flex items-center"><span className="type-price-16" style={{ font: partFont }}>{decimal}</span>{tone === 'member' && <MemberMark size={size} estimated={Boolean(estimate)} />}</span>}
    {(compact || cart) && tone === 'member' && <MemberMark size={size} />}
  </span>
  const origin = originalPrice && <s data-part="original" className={`shrink-0 ${tone==='unavailable'?'text-disabled':'text-tertiary'} ${detail ? 'type-standard-16' : compact ? '' : 'type-strike-12'}`} style={{ font: compact ? vars.price.compactOriginText : undefined, paddingBottom: detail ? vars.space['5'] : cart ? vars.space['2'] : undefined }}>{cart ? '￥' : '¥'}{originalPrice}</s>
  const regular = regularPrice && <span data-part="regular" className="inline-flex items-center" style={{ font: estimate ? (detail ? vars.price.detailReferenceText : compact ? vars.price.compactReferenceText : vars.text.price['12Medium']) : secondaryFont, color: estimate ? vars.color.text.secondary : vars.color.price.default, ...auxStyle }}>¥{regularPrice}{estimate && detail && <OptionalPressable onPress={onEstimatePress} aria-label="查看预估价格说明" className="hit-area-min relative inline-flex items-center justify-center text-center"><Icon name="Right 2" size={12} className="text-secondary" /></OptionalPressable>}</span>
  const member = memberPrice && <span data-part="member" className="inline-flex items-center" style={{ font: secondaryFont, color: vars.color.price.member, ...auxStyle }}><span className="sr-only">绿卡价</span>¥{memberPrice}<MemberMark size={size} /></span>
  const reference = <>{regular}{stacked && memberPrice ? null : origin}{member}</>
  const estimateNode = estimate && <span data-part="estimate-label" className={labelClass} style={{ color, paddingBottom: detail ? vars.space['6'] : vars.space['1'] }}>{estimate}</span>
  const extraNode = extra && (cardMemberExtra
    ? <span data-part="extra" className="inline-flex items-baseline" style={{ paddingTop: regularPrice ? vars.space['3'] : vars.space['4'] }}><span data-part="extra-text" className={`${minorClass} text-tertiary`}>{extra}</span></span>
    : <span data-part="extra" className={`${minorClass} text-tertiary`} style={cardInlineExtra ? { paddingBottom: vars.space['1'] } : auxStyle}>{extra}</span>)
  return <div {...markers} data-price-size={size} className={['inline-flex flex-col items-start whitespace-nowrap', className].filter(Boolean).join(' ')} style={{ gap: stacked && !compact && !memberPrice ? (prefix ? vars.space['2'] : vars.space['1']) : undefined }}>
    <div className={mainRowClass} style={{ gap: detail ? vars.space['6'] : vars.space['2'] }}>
      <span className={contentClass} style={{ gap: contentGap }}>{prefixNode}{detail && estimateNode}<span className={mainRowClass} style={{ gap: compact ? undefined : vars.space['1'] }}>{amount}{unit && (!estimate || cart) && <span data-part="unit" className={`${minorClass} ${tone==='unavailable'?'text-disabled':'text-tertiary'}`} style={cardPriceBaseline ? undefined : detail ? auxStyle : cart ? { paddingBottom: vars.space['2'] } : { paddingBottom: vars.space['1'] }}>{unit}</span>}</span>{!detail && !cart && estimateNode}</span>
      {stacked && memberPrice && origin}{!stacked && reference}
      {extraPlacement === 'inline' && extraNode}
    </div>
    {stacked && (regularPrice || originalPrice || memberPrice) && <div className="inline-flex items-center gap-2">{reference}</div>}
    {cart && estimatedValue && <div data-part="estimated-price" className="inline-flex items-center gap-1 text-price"><span className="type-price-16">¥{estimatedValue}</span><span style={{ font: vars.price.estimateLabelCartText }}>{estimate ?? '预估到手价'}</span></div>}
    {extraPlacement === 'below' && extraNode}
  </div>
}

function LegacyPrice({ value, unit, extra, className }: LegacyPriceProps) {
  const [int, dec] = splitPrice(value)
  return (
    <div {...markers} className={['inline-flex items-end gap-6 whitespace-nowrap', className].filter(Boolean).join(' ')}>
      <div className="flex items-end">
        <div className="flex items-baseline text-price">
          <span className="type-price-16">¥</span>
          <span className="type-price-28">{int}</span>
          {dec && <span className="type-price-16">{dec}</span>}
        </div>
        {unit && <span className="pb-5 type-standard-14 text-tertiary">{unit}</span>}
      </div>
      {extra && <span className="pb-5 type-standard-14 text-tertiary">{extra}</span>}
    </div>
  )
}
