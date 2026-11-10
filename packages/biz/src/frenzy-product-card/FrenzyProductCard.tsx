import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Tag } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyProductCardMeta } from './frenzy-product-card.meta.js'
import compactBuy from './assets/compact-buy.svg'
import listBuy from './assets/list-buy.svg'
import listPriceBg from './assets/list-price-bg.svg'
import lowPrice from '../product-card/assets/tag-low-price-icon.svg'

export interface FrenzyProductCardProps {
  layout?: 'compact' | 'list'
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
}

/** 新版疯抢商卡；保留商品导航和购买两个独立目标，避免嵌套按钮。 */
export function FrenzyProductCard({
  layout = 'compact', image, title, price, originalPrice, unit,
  benefit, channelLabel, tags = [], onPress, onBuyPress,
}: FrenzyProductCardProps) {
  const compact = layout === 'compact'
  const payload = { title, price }
  const [integer, fraction] = price.split('.')
  return (
    <article {...componentMarkers(frenzyProductCardMeta)} data-layout={layout}
      style={{ position: 'relative', display: 'flex', flexDirection: compact ? 'column' : 'row',
        width: compact ? vars.frenzyProductCard.compactWidth : vars.frenzyProductCard.listWidth,
        maxWidth: '100%', gap: compact ? 0 : vars.space['9'],
        padding: compact ? 0 : vars.space['6'], boxSizing: 'border-box',
        background: compact ? 'transparent' : vars.color.bg.card,
        borderRadius: compact ? vars.radius['6'] : vars.radius['12'] }}>
      <OptionalPressable aria-label={`查看${title}`} onPress={onPress && (() => onPress(payload))}
        style={{ display: 'block', position: 'relative', flexShrink: 0, textAlign: 'left',
          width: compact ? '100%' : vars.frenzyProductCard.listImageSize,
          height: compact ? vars.frenzyProductCard.compactWidth : vars.frenzyProductCard.listImageSize }}>
        <img src={image} alt={onPress ? '' : title} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', borderRadius: vars.radius['6'] }} />
        {compact && channelLabel && <span style={{ position: 'absolute', top: 0, left: 0,
          borderTopLeftRadius: vars.radius['6'], borderBottomRightRadius: vars.radius['6'],
          padding: vars.space['3'], font: vars.frenzyProductCard.channelText,
          background: vars.color.status.errorSubtle, color: vars.color.price.default }}>{channelLabel}</span>}
      </OptionalPressable>
      <div style={{ position: 'relative', minWidth: 0, flexGrow: compact ? 0 : 1,
        display: 'flex', flexDirection: 'column', gap: vars.space['3'],
        marginTop: compact ? vars.frenzyProductCard.imageOverlap : vars.space['3'],
        padding: compact ? `${vars.space['3']} ${vars.space['6']} ${vars.space['6']}` : 0,
        backgroundImage: compact ? vars.frenzyProductCard.compactInfoGradient : undefined,
        borderBottomLeftRadius: vars.radius['6'], borderBottomRightRadius: vars.radius['6'],
        // 信息浮在商品图上方但不抢走图片的导航目标。
        pointerEvents: compact ? 'none' : undefined }}>
        <OptionalPressable aria-label={`查看${title}`} onPress={onPress && (() => onPress(payload))}
          style={{ pointerEvents: 'auto', display: '-webkit-box', WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical', overflow: 'hidden', textAlign: 'left',
            minHeight: compact ? vars.size['28'] : vars.size['32'],
            font: compact ? vars.text.standard['12'] : vars.text.header['14'],
            color: compact ? vars.color.text.secondary : vars.color.text.primary }}>
          {title}
        </OptionalPressable>
        {!compact && tags.length > 0 && <div style={{ display: 'flex', gap: vars.space['3'], overflow: 'hidden' }}>
          {tags.slice(0, 3).map((tag) => <Tag key={tag} color="red" size="14">{tag}</Tag>)}
        </div>}
        {compact && benefit && <span style={{ display: 'flex', alignItems: 'center', gap: vars.space['1'], font: vars.text.standard['11'], color: vars.color.price.default, whiteSpace: 'nowrap' }}>
          <img src={lowPrice} alt="" style={{ width: vars.size['8'], height: vars.size['12'] }} />{benefit}
        </span>}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'relative', marginTop: compact ? 0 : 'auto',
          height: compact ? vars.size['32'] : vars.size['36'],
          borderRadius: vars.radius.full, background: vars.color.price.default,
          backgroundImage: compact ? undefined : `url(${listPriceBg})`, backgroundSize: '100% 100%',
          paddingLeft: vars.space['6'], paddingRight: compact ? vars.space['3'] : 0,
          boxSizing: 'border-box', color: vars.color.text.inverse }}>
          <div style={{ display: 'flex', flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'flex-start' : 'baseline', minWidth: 0, overflow: 'hidden' }}>
            <span aria-label={`疯抢价 ${price} 元${unit ?? ''}`} style={{ whiteSpace: 'nowrap', font: compact ? vars.text.price['14'] : vars.text.price['24'] }}>
              <span style={{ font: vars.text.price['12'] }}>¥</span>{integer}
              {fraction && <span style={{ font: vars.text.price['14'] }}>.{fraction}</span>}
              {!compact && unit && <span style={{ font: vars.text.standard['11'], opacity: vars.frenzyProductCard.listSecondaryOpacity }}>{unit}</span>}
            </span>
            {originalPrice && <del style={{ whiteSpace: 'nowrap', marginTop: compact ? vars.frenzyProductCard.priceOverlap : 0,
              marginLeft: compact ? 0 : vars.space['3'],
              font: compact ? vars.text.standard['10'] : vars.text.standard['12'],
              opacity: compact ? vars.frenzyProductCard.originalOpacity : vars.frenzyProductCard.listSecondaryOpacity }}>¥{originalPrice}</del>}
          </div>
          <OptionalPressable aria-label={`抢购${title}`} onPress={onBuyPress && (() => onBuyPress(payload))}
            className="hit-area-min-y" style={{ pointerEvents: 'auto', position: 'relative', display: 'block', flexShrink: 0,
              width: compact ? vars.frenzyProductCard.compactBuySize : vars.frenzyProductCard.listBuyWidth,
              height: compact ? vars.frenzyProductCard.compactBuySize : vars.size['36'] }}>
            <img src={compact ? compactBuy : listBuy} alt="抢" style={{ display: 'block', width: '100%', height: '100%' }} />
          </OptionalPressable>
        </div>
        {!compact && benefit && <span style={{ font: vars.text.standard['11'], color: vars.color.price.default }}>{benefit}</span>}
      </div>
    </article>
  )
}
