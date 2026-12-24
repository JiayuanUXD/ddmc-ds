import { useLayoutEffect, useRef, useState } from 'react'
import { Badge, Button, Icon, OptionalPressable, showToast } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { Price } from '../price/Price.js'
import type { LegacyModuleQualityProductData, LegacyQualityProductData, QualityBubbleData, QualityProductData, QualityRecipeData, QualityRecommendationData } from './quality-product-card.types.js'
import { qualityProductCardMeta } from './quality-product-card.meta.js'
import avatar from './assets/avatar.png'
import thumb from './assets/thumb.png'
import recipeDecoration from './assets/recipe-decoration.png'
import recipeBackground from './assets/recipe-background.png'
import aiLabel from './assets/ai-label.png'
import rank from './assets/rank.png'
import trending from './assets/trending.png'
import './quality-product-card.css'

interface CardActions {
  onPress?: () => void
  onCartPress?: () => void
  onRecipePress?: () => void
  className?: string
}

export type QualityProductCardProps = QualityProductData & CardActions

type ReviewBubbleProps = Omit<QualityBubbleData, 'kind'> & {
  kind: QualityBubbleData['kind'] | 'ranking' | 'plain'
}

type CardData = Omit<QualityProductData, 'bubble'> & { bubble?: ReviewBubbleProps }

// 品质之爱页面配置中的旧字段在渲染入口统一转换，卡片内部只使用独立模块。
function normalizeCard(data: QualityProductData | LegacyModuleQualityProductData | LegacyQualityProductData): CardData {
  if (!('highlightTitle' in data)) {
    const { recommendation } = data
    return {
      ...data,
      recommendation: !recommendation || 'mainColor' in recommendation ? recommendation : {
        title: recommendation.title,
        description: recommendation.description,
        mainColor: recommendation.emphasisColor,
      },
    }
  }
  return {
    id: data.id,
    outOfStock: data.outOfStock,
    badge: data.badge,
    image: data.image,
    title: data.title,
    recommendation: {
      title: data.highlightTitle,
      description: data.bulletPoints.join('｜'),
      mainColor: data.reasonTone ?? 'green',
    },
    price: { value: data.price, unit: data.unit, originalPrice: data.originPrice },
    bubble: data.rankBadge ? { kind: data.badgeKind ?? 'plain', text: data.rankBadge } : undefined,
    recipe: data.recipe,
  }
}

const reviewGraphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : undefined

export function QualityReviewBubble({ kind, text }: ReviewBubbleProps) {
  const textRef = useRef<HTMLSpanElement>(null)
  const [wrapped, setWrapped] = useState(false)
  const hasArrow = kind === 'comment' || kind === 'aiComment' || kind === 'ranking'
  const copy = kind === 'ranking' ? text.replace(/^TOP\s*/, '') : text
  let endingStart = copy.length
  if (hasArrow) {
    const segments = reviewGraphemes?.segment(copy)
    const last = segments?.containing(copy.length - 1)
    // 文案末尾的两个字形和箭头一起换行，避免引号或箭头落单。
    endingStart = last
      ? segments?.containing(last.index - 1)?.index ?? 0
      : copy.length - Array.from(copy).slice(-2).join('').length
  }

  // 圆角随实际换行结果变化。
  useLayoutEffect(() => {
    const element = textRef.current!
    const measure = () => setWrapped(element.offsetHeight > parseFloat(getComputedStyle(element).lineHeight))
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [kind, text])

  return (
    <span className="quality-review relative flex w-fit items-center gap-3 text-inverse type-standard-11" data-kind={kind} data-wrapped={wrapped}>
      {kind === 'comment' && <img src={avatar} alt="" className="quality-review-icon" />}
      {kind === 'approval' && <img src={thumb} alt="" className="quality-review-icon" />}
      {kind === 'aiComment' && <img src={aiLabel} className="quality-ai-label" alt="AI妙评" />}
      {kind === 'ranking' && <span className="quality-rank-box relative shrink-0"><img src={rank} className="quality-rank" alt="TOP" /></span>}
      {kind === 'trending' && <img src={trending} className="quality-trending" alt="" />}
      <span ref={textRef} className="quality-review-text block min-w-0">
        <span data-part="quality-review-copy">
          {copy.slice(0, endingStart)}
          {hasArrow && (
            <span className="whitespace-nowrap">
              <span data-part="quality-review-ending">{copy.slice(endingStart)}</span>
              <Icon name="Right 2" size={12} className="align-top mt-1" />
            </span>
          )}
        </span>
      </span>
    </span>
  )
}

export function QualityProductRecommendation({ title, description, mainColor }: QualityRecommendationData) {
  return (
    <span className="quality-reason flex flex-col gap-6 rounded-3 py-6 ps-6 w-full" data-main-color={mainColor}>
      <span className="quality-highlight self-start type-header-12">{title}</span>
      <span className="type-standard-11 text-secondary">{description}</span>
    </span>
  )
}

export function QualityRecipeLink({ recipe, onPress }: { recipe: QualityRecipeData; onPress?: () => void }) {
  return (
    <OptionalPressable onPress={onPress} aria-label={recipe.title} className="quality-recipe relative hit-area-min-y flex items-center text-left text-inverse" style={{ backgroundImage: `url("${recipeBackground}")` }}>
      <img src={recipeDecoration} className="quality-recipe-decoration" alt="" aria-hidden="true" />
      <span className="quality-recipe-label relative type-header-12">菜谱</span>
      <img className="quality-recipe-thumb" src={recipe.image} alt="" />
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span className="type-header-11 truncate">{recipe.title}</span>
        <span className="quality-recipe-detail truncate">{recipe.detail}</span>
      </span>
      <Icon name="Right 2" size={12} className="shrink-0" />
    </OptionalPressable>
  )
}

export function QualityProductCard({ onPress, onCartPress, onRecipePress, className, ...data }: QualityProductCardProps | ((LegacyModuleQualityProductData | LegacyQualityProductData) & CardActions)) {
  const item = normalizeCard(data)
  return (
    <article {...componentMarkers(qualityProductCardMeta)} className={['quality-product-card flex flex-col gap-3', className].filter(Boolean).join(' ')} data-product-id={item.id} data-theme="light" data-ddmc-theme-support="light-only">
      <div data-part="quality-product-body" className="flex flex-col bg-card rounded-6 overflow-hidden">
        <OptionalPressable aria-label={item.title} onPress={onPress} className="quality-product-photo relative block w-full text-left">
          <img src={item.image} alt={item.title} className="block w-full h-full object-cover" />
          {item.bubble && <span className="quality-review-position absolute"><QualityReviewBubble {...item.bubble} /></span>}
        </OptionalPressable>
        <div data-part="quality-product-info" className="flex flex-col gap-6 p-9">
          <OptionalPressable onPress={onPress} className="flex flex-col gap-6 text-left">
            <span className="type-header-14 text-primary">{item.title}</span>
            {item.recommendation && <QualityProductRecommendation {...item.recommendation} />}
          </OptionalPressable>
          <div className="flex items-center justify-between gap-6">
            <Price value={item.price.value} size="card" unit={item.price.unit ?? '/份'} originalPrice={item.price.originalPrice} />
            <span className="relative inline-flex shrink-0" data-part="quality-cart-action">
              {item.outOfStock ? (
                <OptionalPressable
                  aria-label="立即加购"
                  aria-disabled="true"
                  onPress={onCartPress && (() => showToast('商品已被抢光了'))}
                  className="quality-cart-unavailable relative hit-area-min inline-flex h-24 items-center justify-center rounded-full px-9 py-5 text-inverse"
                >立即加购</OptionalPressable>
              ) : (
                <Button variant="primary" size="medium" onPress={onCartPress}>立即加购</Button>
              )}
              {item.badge && <Badge {...item.badge} size="small" className="absolute -top-3 -right-3 pb-1" />}
            </span>
          </div>
        </div>
      </div>
      {item.recipe && <QualityRecipeLink recipe={item.recipe} onPress={onRecipePress} />}
    </article>
  )
}
