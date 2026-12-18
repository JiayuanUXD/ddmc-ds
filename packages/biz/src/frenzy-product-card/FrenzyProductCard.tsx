import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { CartButton, OptionalPressable, type BadgeData } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyProductCardMeta } from './frenzy-product-card.meta.js'
import { FrenzyListCard } from './FrenzyListCard.js'
import compactBuy from './assets/compact-buy.svg'
import lowPriceIcon from '../product-card/assets/tag-low-price-icon.svg'
import memberLeaf from './assets/member-leaf.svg'
import compactSoldOut from './assets/compact-sold-out.svg'

export interface FrenzyProductCardProps {
  layout?: 'compact' | 'list'
  listStyle?: 'card' | 'flush'
  priceType?: 'regular' | 'mind' | 'channel'
  compactPriceStyle?: 'frenzy' | 'standard' | 'member'
  subtitle?: string
  orderCompleted?: boolean
  outOfStock?: boolean
  campaignStock?: 'available' | 'sold-out'
  badge?: BadgeData
  progress?: { value: number; text: string }
  limitLabel?: string
  onRemindPress?: (payload: { title: string; price: string }) => void
  onSimilarPress?: (payload: { title: string; price: string }) => void
  image: string
  title: string
  price: string
  originalPrice?: string
  unit?: string
  benefit?: string
  channelLabel?: string
  tags?: string[]
  onPress?: (payload: { title: string; price: string }) => void
  onBuyPress?: (payload: { title: string; price: string }) => void
  onBuyReject?: (payload: { title: string; price: string; reason: 'sold-out' | 'order-completed' }) => void
}

/** 新版疯抢商卡；保留商品导航和购买两个独立目标，避免嵌套按钮。 */
export function FrenzyProductCard({
  layout = 'compact', listStyle = 'flush', image, title, price, originalPrice, unit,
  benefit, channelLabel, tags = [], onPress, onBuyPress, compactPriceStyle = 'frenzy', ...listProps
}: FrenzyProductCardProps) {
  const compact = layout === 'compact'
  const payload = { title, price }
  const compactUnavailable = Boolean(listProps.outOfStock || listProps.campaignStock === 'sold-out')
  const compactMuted = compactUnavailable || listProps.orderCompleted
  const compactBuyPress = compactUnavailable || listProps.orderCompleted
    ? listProps.onBuyReject && (() => listProps.onBuyReject!({ ...payload, reason: compactUnavailable ? 'sold-out' : 'order-completed' }))
    : onBuyPress && (() => onBuyPress(payload))
  const [integer, fraction] = price.split('.')
  return (
    <article {...componentMarkers(frenzyProductCardMeta)} data-layout={layout} data-list-style={compact ? undefined : listStyle}
      style={{ position: 'relative', display: 'flex', flexDirection: compact ? 'column' : 'row',
        width: compact ? vars.frenzyProductCard.compactWidth : `var(--frenzy-list-width, ${vars.frenzyProductCard.listWidth})`,
        maxWidth: '100%', gap: compact ? 0 : vars.space['9'],
        padding: !compact && listStyle === 'card' ? `${vars.space['3']} ${vars.space['9']} ${vars.space['3']} ${vars.space['3']}` : 0, boxSizing: 'border-box',
        background: vars.color.bg.card,
        '--cart-button-fill': vars.color.price.default,
        borderRadius: compact ? vars.radius['6'] : vars.radius['12'] } as CSSProperties}>
      {!compact ? <FrenzyListCard {...listProps} listStyle={listStyle} image={image} title={title} price={price} originalPrice={originalPrice} unit={unit} benefit={benefit} tags={tags} onPress={onPress} onBuyPress={onBuyPress} /> : <>
      <OptionalPressable aria-label={`查看${title}`} onPress={onPress && (() => onPress(payload))}
        style={{ position: 'absolute', inset: 0, top: 'var(--frenzy-card-navigation-top, 0)', width: '100%', textAlign: 'left', borderRadius: 'inherit', pointerEvents: onPress ? 'auto' : 'none' }} />
      <span style={{ display: 'block', position: 'relative', flexShrink: 0, pointerEvents: 'none',
          width: '100%', height: vars.frenzyProductCard.compactWidth, background: vars.color.bg.card, borderRadius: vars.radius['6'] }}>
        <img src={image} alt={onPress ? '' : title} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', borderRadius: vars.radius['6'] }} />
        {listProps.outOfStock && <span style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <img src={compactSoldOut} alt="" style={{ position: 'absolute', inset: 0, display: 'block' }} />
          <span style={{ position: 'relative', borderRadius: vars.radius.full, padding: `${vars.space['5']} ${vars.space['12']}`, background: vars.productCard.outOfStockOverlayBg, color: vars.color.text.inverse, font: vars.text.standard['12'] }}>抢光了</span>
        </span>}
        {channelLabel && <span style={{ position: 'absolute', top: 0, left: 0,
          borderTopLeftRadius: vars.radius['6'], borderBottomRightRadius: vars.radius['6'],
          padding: vars.space['3'], font: vars.frenzyProductCard.channelText,
          background: vars.color.status.errorSubtle, color: vars.color.price.default }}>{channelLabel}</span>}
      </span>
      <div style={{ position: 'relative', minWidth: 0, flexGrow: 0,
        display: 'flex', flexDirection: 'column', gap: vars.space['3'],
        marginTop: vars.frenzyProductCard.imageOverlap,
        padding: `${vars.space['3']} ${vars.space['6']} var(--frenzy-compact-bottom-padding, ${vars.space['6']})`,
        backgroundImage: vars.frenzyProductCard.compactInfoGradient,
        borderBottomLeftRadius: vars.radius['6'], borderBottomRightRadius: vars.radius['6'],
        // 信息视觉层透传到商卡导航；购买入口单独接收指针。
        pointerEvents: 'none' }}>
        <span data-part="product-title" style={{ display: '-webkit-box', WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical', overflow: 'hidden', textAlign: 'left',
            height: vars.size['28'], minHeight: vars.size['28'], flexShrink: 0,
            font: vars.text.standard['12'],
            color: vars.color.text.secondary }}>
          {title}
        </span>
        {(compactPriceStyle === 'frenzy' || benefit || tags.length > 0) && <span style={{ display: 'flex', height: vars.size['14'], flexShrink: 0, overflow: 'hidden', alignItems: 'center', gap: vars.space['3'], font: vars.text.standard['11'], color: vars.color.price.default, whiteSpace: 'nowrap' }}>
          {[benefit, ...tags].filter((text): text is string => Boolean(text)).map((text, i) => <span key={`${text}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: vars.space['1'], flexShrink: 0 }}>{/^近\s*\d+\s*天低价$/.test(text) && <img src={lowPriceIcon} alt="" style={{ display: 'block', width: vars.size['8'], height: vars.size['12'], flexShrink: 0 }} />}{text}</span>)}
        </span>}
        {compactPriceStyle !== 'frenzy' ? <div style={{ height: `var(--frenzy-compact-price-height, ${vars.size['32']})`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: compactPriceStyle === 'member' ? vars.color.brand.pressed : vars.color.price.default }}><span style={{ display: 'flex', alignItems: 'baseline', font: vars.text.price['14'] }}>¥{price}{compactPriceStyle === 'member' && <img src={memberLeaf} alt="会员价" />}<span style={{ font: vars.text.standard['10'], color: vars.color.text.tertiary }}>{unit}</span></span><OptionalPressable aria-label={`加购${title}`} onPress={onBuyPress && (() => onBuyPress(payload))} className="hit-area-min-s text-center" style={{ pointerEvents: 'auto', position: 'relative', display: 'inline-flex', flexShrink: 0, textAlign: 'center' }}><span style={{ pointerEvents: 'none', display: 'inline-flex' }}><CartButton size="medium" /></span></OptionalPressable></div> : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'relative', marginTop: 0,
          height: vars.size['32'],
          borderRadius: vars.radius.full, background: vars.color.price.default,
          paddingLeft: vars.space['6'], paddingRight: vars.space['3'],
          boxSizing: 'border-box', color: vars.color.text.inverse, opacity: compactMuted ? vars.opacity.disabled : undefined }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, overflow: 'hidden' }}>
            <span aria-label={`疯抢价 ${price} 元${unit ?? ''}`} style={{ whiteSpace: 'nowrap', font: vars.text.price['14'] }}>
              <span style={{ font: vars.text.price['12'] }}>¥</span>{integer}
              {fraction && <span style={{ font: vars.text.price['14'] }}>.{fraction}</span>}

            </span>
            {originalPrice && <del style={{ whiteSpace: 'nowrap', marginTop: vars.frenzyProductCard.priceOverlap,
              marginLeft: 0,
              font: vars.text.standard['10'],
              opacity: vars.frenzyProductCard.originalOpacity }}>¥{originalPrice}</del>}
          </div>
          <OptionalPressable aria-label={`抢购${title}`} onPress={compactBuyPress}
            className="hit-area-min-s text-center" style={{ pointerEvents: 'auto', position: 'relative', display: 'block', flexShrink: 0,
              width: vars.frenzyProductCard.compactBuySize,
              height: vars.frenzyProductCard.compactBuySize }}>
            <img src={compactBuy} alt="抢" style={{ display: 'block', width: '100%', height: '100%' }} />
          </OptionalPressable>
        </div>
        }
      </div>
      </>}
    </article>
  )
}
