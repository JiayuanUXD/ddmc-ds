import type {CSSProperties} from 'react'
import { CartButton, OptionalPressable, Tag, type BadgeData } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { Price } from '../price/Price.js'
import { searchProductCardMeta } from './search-product-card.meta.js'
export interface SearchProductCardProps {
  layout?: 'compact-row' | 'search-tile'
  image: string
  title: string
  price: string
  unit?: string
  originPrice?: string
  priceTone?: 'default' | 'member'
  promotionLabel?: string
  style?: CSSProperties
  orderCount?: string
  badge?: BadgeData
  onPress?: (p: { title: string; price: string }) => void
  onCartPress?: (p: { title: string; price: string }) => void
  className?: string
}
export function SearchProductCard({
  layout = 'compact-row',
  image,
  title,
  price,
  unit = '/份',
  originPrice,
  priceTone = 'default',
  promotionLabel,
  style,
  orderCount,
  badge,
  onPress,
  onCartPress,
  className = '',
}: SearchProductCardProps) {
  const markers = componentMarkers(searchProductCardMeta)
  const handleCardClick = () => onPress?.({ title, price })
  const handleCartClick = () => onCartPress?.({ title, price })
  if (layout === 'compact-row') {
    return (
      <div
        {...markers}
        className={['relative w-full rounded-6 bg-card p-6', className].join(' ')}
        style={{ height: `calc(${vars.size['72']} + ${vars.space['12']})`,...style }}
      >
        <OptionalPressable
          onPress={onPress && handleCardClick}
          aria-label={`查看${title}`}
          className="relative flex h-full w-full items-start gap-3 text-left"
        >
          <span
            className="relative shrink-0 overflow-hidden"
            style={{ width: vars.searchProductCard.imageSize, height: vars.searchProductCard.imageSize }}
          >
            <img src={image} alt="" className="h-full w-full object-contain" />
          </span>
          <span className="flex h-full min-w-0 flex-1 flex-col justify-between">
            <span className="flex flex-col items-start gap-3">
              <span data-part="title" className="type-standard-12 text-primary line-clamp-2">{title}</span>
              {promotionLabel ? <Tag size="14" tone={{bg:'color.status.error-subtle',border:'color.status.error-border',text:'color.price.default'}}>{promotionLabel}</Tag> : orderCount && (
                <span
                  className="inline-flex self-start rounded-3 px-3 py-1 type-standard-10 text-price"
                  style={{ background: vars.color.status.errorSubtle }}
                >
                  {orderCount}
                </span>
              )}
            </span>
            <span
              className="flex items-center justify-between pt-3"
              style={{ paddingBottom: originPrice ? 0 : vars.space['2'] }}
            >
              <Price
                size="compact"
                tone={priceTone}
                layout="stacked"
                value={price}
                unit={unit}
                originalPrice={originPrice}
              />
              <span
                aria-hidden
                style={{ width: vars.cartButton.sizeMedium, height: vars.cartButton.sizeMedium }}
              />
            </span>
          </span>
        </OptionalPressable>
        <span className="absolute right-6" style={{ bottom: vars.space['6'] }}>
          <CartButton
            size="medium"
            state="default"
            badge={badge}
            onPress={onCartPress ? handleCartClick : undefined}
          />
        </span>
      </div>
    )
  }

  if (layout === 'search-tile')
    return (
      <div
        {...markers}
        className={['relative flex h-full w-full flex-col overflow-hidden rounded-6 bg-card', className].join(
          ' ',
        )}
      >
        <OptionalPressable
          onPress={onPress && handleCardClick}
          aria-label={`查看${title}`}
          className="relative block w-full"
        >
          <img
            src={image}
            alt=""
            className="object-contain"
            style={{
              width: vars.searchProductCard.tileImageSize,
              height: vars.searchProductCard.tileImageSize,
            }}
          />
          {orderCount && (
            <span
              className="absolute bottom-0 left-6 rounded-3 px-3 py-1 type-standard-10 text-price"
              style={{ background: vars.color.status.errorSubtle }}
            >
              {orderCount}
            </span>
          )}
        </OptionalPressable>
        <div className="flex flex-1 flex-col justify-between gap-3 p-6">
          <OptionalPressable
            onPress={onPress && handleCardClick}
            aria-label={title}
            data-part="title"
            className="type-standard-12 text-primary line-clamp-2 text-left"
            style={{ minHeight: `calc(${vars.size['14']} + ${vars.size['14']})` }}
          >
            {title}
          </OptionalPressable>
          <div className="flex items-center justify-between gap-3 pt-3">
            <Price
              size="compact"
              tone={priceTone}
              layout="stacked"
              value={price}
              unit={unit}
              originalPrice={originPrice}
            />
            <CartButton
              size="medium"
              state="default"
              badge={badge}
              onPress={onCartPress ? handleCartClick : undefined}
            />
          </div>
        </div>
      </div>
    )

  return null
}
