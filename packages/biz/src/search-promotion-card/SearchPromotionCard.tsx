import './search-promotion-card.css'
import { useLayoutEffect, useRef, useState } from 'react'
import { Icon, ImageDim, OptionalPressable, Swiper, type SwiperRef } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { SearchProductCard } from '../search-product-card/SearchProductCard.js'
import type { SearchProduct } from '../search-products.js'
import { searchPromotionCardMeta } from './search-promotion-card.meta.js'
export interface SearchPromotionCardProps {
  layout?: 'card' | 'list'
  kind?: 'exchange' | 'multi-buy' | 'bundle'
  content?: 'static' | 'carousel'
  title?: string
  products?: SearchProduct[]
  onPress?: () => void
  onProductPress?: (p: { key: string }) => void
  onCartPress?: (p: { key: string }) => void
  className?: string
}
const TITLE = { exchange: '已满1件，可享换购', 'multi-buy': '每买3件享7.9折', bundle: '最佳搭配' }
export function SearchPromotionCard({
  layout = 'card',
  kind = 'exchange',
  content = 'carousel',
  title,
  products = [],
  onPress,
  onProductPress,
  onCartPress,
  className,
}: SearchPromotionCardProps) {
  const card = layout === 'card'
  const carousel = content === 'carousel'
  const viewport = useRef<HTMLDivElement>(null)
  const swiper = useRef<SwiperRef>(null)
  const [active, setActive] = useState(0)
  const [slideSize, setSlideSize] = useState(100)
  const visibleProducts = products.slice(0, carousel ? 9 : 3)
  const pages = !carousel
    ? [visibleProducts]
    : card
      ? Array.from({ length: Math.ceil(visibleProducts.length / 3) }, (_, i) => visibleProducts.slice(i * 3, i * 3 + 3))
      : visibleProducts.map((product) => [product])
  const groupCount = pages.length
  const productKeys = visibleProducts.map((product) => product.key).join('|')
  useLayoutEffect(() => { setActive(0) }, [productKeys, layout, content])
  useLayoutEffect(() => {
    const node = viewport.current
    if (!node || card || !carousel) return
    const measure = () => {
      const style = getComputedStyle(node)
      const width = node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const image = parseFloat(style.getPropertyValue('--search-product-card-tile-image-size'))
      const gap = parseFloat(style.getPropertyValue('--space-6'))
      if (width > 0) setSlideSize(Math.min(100, (image + gap) / width * 100))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [card, carousel])
  const renderPage = (page: SearchProduct[], i: number) => (
    <div key={i} className={card ? 'w-full px-3' : carousel ? 'h-full w-full pr-6' : 'h-full w-full'}>
      <div className={card ? 'flex flex-col rounded-6 bg-card' : carousel ? 'h-full w-full' : 'h-full grid grid-cols-3 gap-6 rounded-6 bg-card'}>
        {page.map((p) => (
          <div key={p.key} className={card ? 'min-w-0 w-full' : 'h-full min-w-0 w-full'}>
            <SearchProductCard
              layout={card ? 'compact-row' : 'search-tile'}
              image={p.image}
              title={p.title}
              price={p.price}
              priceTone={p.priceTone}
              originPrice={p.originPrice}
              orderCount={p.orderCount}
              onPress={onProductPress && (() => onProductPress({ key: p.key }))}
              onCartPress={onCartPress && (() => onCartPress({ key: p.key }))}
            />
          </div>
        ))}
      </div>
    </div>
  )
  return (
    <section
      {...componentMarkers(searchPromotionCardMeta)}
      data-theme="light"
      data-ddmc-theme-support="light-only"
      aria-label={title ?? TITLE[kind]}
      className={['relative isolate overflow-hidden rounded-card', !card ? 'px-9' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={{
        width: card ? vars.searchPromotionCard.width : '100%',
        height: card
          ? carousel
            ? vars.searchPromotionCard.cardHeight
            : vars.searchPromotionCard.staticHeight
          : vars.searchPromotionCard.listHeight,
      }}
    >
      <div
        className="pointer-events-none absolute inset-y-0 rounded-card"
        style={{
          left: card ? 0 : vars.space['9'],
          right: card ? 0 : vars.space['9'],
          backgroundImage:
            kind === 'bundle' ? vars.searchPromotionCard.bundleBg : vars.searchPromotionCard.exchangeBg,
        }}
      >
        <ImageDim />
      </div>
      <div
        className={[
          'relative flex items-center justify-between gap-3 pl-9 pr-6 pt-12',
          card && !carousel ? 'pb-8' : 'pb-9',
        ].join(' ')}
      >
        <span
          className="type-header-14 min-w-0 flex-1 whitespace-nowrap"
          style={{ color: kind === 'bundle' ? vars.color.brand.default : vars.color.price.default }}
        >
          {title ??
            (kind === 'exchange' ? (
              <>
                <span className="text-primary">已满1件，</span>可享换购{!card ? '商品' : ''}
              </>
            ) : kind === 'bundle' ? (
              <>
                <span className="text-primary">最佳</span>搭配
              </>
            ) : (
              <>
                <span className="text-primary">每买</span>3<span className="text-primary">件享</span>7.9
                <span className="text-primary">折</span>
              </>
            ))}
        </span>
        {(carousel || !card) && (
          <OptionalPressable
            onPress={onPress}
            aria-label="查看更多活动商品"
            className="hit-area-min-y relative inline-flex shrink-0 items-center type-standard-12 text-center"
            style={{ color: kind === 'bundle' ? vars.color.brand.default : vars.color.price.default }}
          >
            {card ? '更多' : '查看更多'}
            <Icon name="Right 2" size={12} />
          </OptionalPressable>
        )}
      </div>
      <div
        ref={viewport}
        tabIndex={carousel && groupCount > 1 ? 0 : undefined}
        aria-label={carousel ? '活动商品轮播' : undefined}
        className={['ddmc-search-promotion-scroll relative', card ? '' : 'ddmc-search-promotion-list px-6 pb-6'].join(' ')}
        onKeyDown={(event) => {
          if (!carousel || groupCount <= 1) return
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault()
            const direction = event.key === 'ArrowRight' ? 1 : -1
            swiper.current?.swipeTo((active + direction + groupCount) % groupCount)
          }
        }}
      >
        {carousel && pages.length > 0 ? (
          <Swiper
            key={layout + ':' + productKeys}
            ref={swiper}
            aria-label="活动商品轮播"
            loop={groupCount > 1}
            stepByGesture
            slideSize={card ? undefined : slideSize}
            showIndicator={false}
            onIndexChange={({ index }) => setActive(index)}
          >
            {pages.map(renderPage)}
          </Swiper>
        ) : pages.map(renderPage)}
      </div>
      {card && carousel && pages.length > 1 && (
        <div
          className="relative mt-6 flex justify-center gap-4"
          aria-label={`第${active + 1}组，共${pages.length}组商品`}
        >
          {pages.map((_, i) => (
            <span
              key={i}
              aria-hidden
              className="h-5 rounded-full"
              style={{
                width: active === i ? vars.size['9'] : vars.size['5'],
                background:
                  active === i
                    ? kind === 'bundle'
                      ? vars.color.brand.default
                      : vars.color.price.default
                    : vars.color.text.inverse,
              }}
            />
          ))}
        </div>
      )}
    </section>
  )
}
