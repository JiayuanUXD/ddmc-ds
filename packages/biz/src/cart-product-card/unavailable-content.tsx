import { vars } from '@ddmc-ds/tokens'
import { Button, Icon, OptionalPressable, ProductImage, SelectButtonOption } from '@ddmc-ds/ui'
import { Price } from '../price/Price.js'
import type { CartProductCardProps } from './CartProductCard.js'
import replacementGuide from './assets/replacement-guide.svg'

/** 失效商卡的推荐与替换区域只消费业务结果，不自行推断相似商品。 */
export function UnavailableContent({ image, title, price, unit, unavailableText = '补货中', similarRecommendations, replacement,
  onSimilarPress, onCloseRecommendations, onRecommendationPress, onReplacementPress, onReplacementClose }: CartProductCardProps) {
  return <div className="flex flex-col" style={{ padding: vars.space['9'] }}>
    <div className="flex items-start" style={{ gap: vars.space['9'] }}>
      <div className="flex shrink-0 items-center" style={{ gap: vars.space['6'] }}>
        <SelectButtonOption selectionMode="multiple" state="disabled" aria-label={`勾选${title}`} />
        <ProductImage src={image} alt={title} available={false} statusText={unavailableText} />
      </div>
      {similarRecommendations?.length ? <div className="flex flex-1 min-w-0 rounded-card" style={{ background: vars.cartItemGroup.imageOverlay, gap: vars.space['6'] }}>
        <OptionalPressable onPress={onCloseRecommendations} aria-label="关闭相似推荐" className="relative hit-area-min-y shrink-0 self-start bg-transparent text-disabled text-center" style={{ paddingTop: vars.space['6'], paddingLeft: vars.space['6'], paddingRight: vars.space['3'], paddingBottom: vars.space['3'] }}><Icon name="Close" size={12} /></OptionalPressable>
        <div className="flex flex-1 min-w-0 justify-between" style={{ paddingTop: vars.space['6'], paddingBottom: vars.space['3'] }}>
          {similarRecommendations.map((rec, index) => <OptionalPressable key={index} onPress={onRecommendationPress && (() => onRecommendationPress({ index }))}
            className="relative flex shrink-0 flex-col items-center text-center bg-transparent p-0" style={{ gap: vars.space['2'] }}>
            <img src={rec.image} alt={rec.title ?? `相似商品${index + 1}`} className="rounded-9 bg-card object-contain" style={{ width: vars.cartItemGroup.recommendationImageSize, height: vars.cartItemGroup.recommendationImageSize }} />
            <span className="type-price-12 text-price">¥{rec.price}</span>
          </OptionalPressable>)}
        </div>
        <OptionalPressable onPress={onSimilarPress} className="relative flex shrink-0 flex-col items-center text-center justify-center bg-transparent text-tertiary text-center" style={{ height: vars.cartItemGroup.imageSize, paddingLeft: vars.space['12'], paddingRight: vars.space['12'] }}>
          <span className="type-standard-11 break-all" style={{ width: vars.size['12'] }}>更多相似</span><Icon name="Right circle" size={12} />
        </OptionalPressable>
      </div> : <div className="flex flex-1 min-w-0 flex-col" style={{ gap: vars.space['6'] }}>
        <span className="type-standard-14 text-disabled">{title}</span>
        <Price size="cart" tone="unavailable" value={price} unit={unit} />
      </div>}
    </div>
    {replacement && <div className="flex flex-col self-end" style={{ width: `calc(100% - ${vars.size['24']} - ${vars.space['4']})`, gap: vars.space['9'], marginTop: `calc(${vars.size['0']} - ${vars.size['24']} - ${vars.size['1']})` }}>
      <div className="flex items-center justify-center text-brand" style={{ gap: vars.space['3'] }}>
        <img src={replacementGuide} alt="" className="block" /><span className="type-standard-14">发现一款相似替换商品</span>
      </div>
      <div className="flex rounded-card" style={{ background: vars.color.bg.brandSubtle, padding: vars.space['9'], gap: vars.space['9'] }}>
        <ProductImage src={replacement.image} alt={replacement.title} size="medium" />
        <div className="flex flex-1 min-w-0 flex-col justify-between">
          <div className="flex items-start" style={{ gap: vars.space['9'] }}>
            <span className="flex-1 min-w-0 type-standard-14 text-primary">{replacement.title}</span>
            <OptionalPressable onPress={onReplacementClose} aria-label="关闭相似替换商品" className="relative hit-area-min-y shrink-0 bg-transparent p-0 text-disabled text-center"><Icon name="Close" size={16} /></OptionalPressable>
          </div>
          <div className="flex items-center justify-between">
            <Price size="compact" value={replacement.price} unit={replacement.unit} />
            <Button size="medium" onPress={onReplacementPress}>一键替换</Button>
          </div>
        </div>
      </div>
    </div>}
  </div>
}
