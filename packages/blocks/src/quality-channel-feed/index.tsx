import { useEffect, useRef, useState } from 'react'
import { OptionalPressable } from '@ddmc-ds/ui'
import { QualityProductCard } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { qualityChannelFeedDef, qualityChannelFeedProps } from './quality-channel-feed.contract.js'
import type { z } from 'zod'
import './quality-channel-feed.css'

type FeedProps = z.infer<typeof qualityChannelFeedProps>

export function QualityCategoryTab({ label, active, onPress }: { label: string; active: boolean; onPress?: () => void }) {
  return (
    <OptionalPressable onPress={onPress} aria-pressed={active} className="quality-category relative flex items-center justify-center p-3 text-center type-standard-12" data-active={active}>
      {label}
    </OptionalPressable>
  )
}

export function QualityChannelBanner({ image, label, onPress }: { image: string; label: string; onPress?: () => void }) {
  return <OptionalPressable aria-label={label} onPress={onPress} className="block w-full"><img src={image} alt={label} className="quality-banner w-full block rounded-6" /></OptionalPressable>
}

export function QualityBrowseDepth({ current, total }: { current: number; total: number }) {
  return (
    <div className="quality-depth relative flex items-center flex-col type-price-12-medium" aria-label={`可视范围内最下面是第 ${current} 件商品，共 ${total} 件`}>
      <span className="text-primary">{current}</span>
      <span className="quality-depth-divider" />
      <span className="text-tertiary">{total}</span>
    </div>
  )
}

function QualityFeedEmpty() {
  return <p className="text-inverse type-standard-14 text-center py-24">暂无商品</p>
}

function Feed({ props, onCategorySelect, onCardPress, onAdd, onBannerPress, onRecipePress }: {
  props: FeedProps
  onCategorySelect?: (payload: { id: string }) => void
  onCardPress?: (payload: { id: string }) => void
  onAdd?: (payload: { id: string }) => void
  onBannerPress?: () => void
  onRecipePress?: (payload: { id: string }) => void
}) {
  const group = props.collections?.find(collection => collection.id === (props.collectionOverride || props.activeTopicId))
  const categories = group?.categories ?? props.categories
  const products = group?.products ?? props.products
  const banner = group?.banner ?? props.banner
  const bannerLabel = group?.bannerLabel ?? props.bannerLabel ?? '活动横幅'
  const visible = props.activeCategoryId === 'rec' ? products : products.filter(product => product.categoryId === props.activeCategoryId)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [depth, setDepth] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const productIds = visible.map(product => product.id).join('\0')
  useEffect(() => {
    const container = list.current
    const scroller = container?.closest<HTMLElement>('[data-part="secondary-scroll-content"], [data-part="primary-scroll-content"]')
    if (!container || !scroller) return
    scroller.scrollTop = 0
    const cards = [...container.querySelectorAll<HTMLElement>('[data-product-id]')]
    let frame = 0
    const measure = () => {
      const viewport = scroller.getBoundingClientRect()
      const template = scroller.closest('[data-ddmc-template]')
      const pinnedHeader = template?.querySelector<HTMLElement>('.quality-header-fixed') ?? template?.querySelector<HTMLElement>('.quality-header-embedded')
      const top = Math.max(viewport.top, pinnedHeader?.getBoundingClientRect().bottom ?? viewport.top)
      const lastVisible = cards.findLastIndex(card => {
        const rect = card.getBoundingClientRect()
        return rect.top < viewport.bottom && rect.bottom > top
      })
      setDepth(lastVisible + 1)
    }
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(update)
    observer.observe(scroller)
    observer.observe(container)
    cards.forEach(card => observer.observe(card))
    scroller.addEventListener('scroll', update, { passive: true })
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      scroller.removeEventListener('scroll', update)
    }
  }, [props.activeTopicId, props.activeCategoryId, props.collectionOverride, productIds])
  return (
    <div className="quality-feed flex items-start" data-theme="light" data-ddmc-theme-support="light-only" data-sidebar={categories.length > 0}>
      {categories.length > 0 && (
        <nav aria-label="商品分类" className="quality-categories flex shrink-0 flex-col">
          {categories.map(cat => (
            <QualityCategoryTab key={cat.id} label={cat.label} active={cat.id === props.activeCategoryId} onPress={onCategorySelect && (() => onCategorySelect({ id: cat.id }))} />
          ))}
        </nav>
      )}
      <div ref={list} data-part="quality-products" className="flex flex-1 min-w-0 flex-col gap-9 pt-6">
        {banner && props.activeCategoryId === 'rec' && <QualityChannelBanner image={banner} label={bannerLabel} onPress={onBannerPress} />}
        {visible.map(item => (
          <QualityProductCard
            key={item.id}
            {...item}
            badge={quantities[item.id] === undefined ? item.badge : { ...item.badge, type: 'count', count: quantities[item.id] }}
            onPress={onCardPress && (() => onCardPress({ id: item.id }))}
            onCartPress={onAdd && (() => {
              setQuantities(current => ({ ...current, [item.id]: (current[item.id] ?? item.badge?.count ?? 0) + 1 }))
              onAdd({ id: item.id })
            })}
            onRecipePress={onRecipePress && (() => onRecipePress({ id: item.id }))}
          />
        ))}
        {visible.length === 0 && <QualityFeedEmpty />}
      </div>
      {props.showDepth && visible.length > 0 && (
        <QualityBrowseDepth current={depth} total={visible.length} />
      )}
    </div>
  )
}

export const qualityChannelFeedBlock = defineBlock({
  ...qualityChannelFeedDef,
  render: (props, ctx) => <Feed props={props} onCategorySelect={ctx.handler('categorySelect')} onCardPress={ctx.handler('cardPress')} onAdd={ctx.handler('add')} onBannerPress={ctx.handler('bannerPress')} onRecipePress={ctx.handler('recipePress')} />,
})

export default qualityChannelFeedBlock
