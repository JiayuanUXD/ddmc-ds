import { Button, ImageDim, withImageDim, LayeredImage, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import type { SearchProduct } from '../search-products.js'
import { searchRankingCardMeta } from './search-ranking-card.meta.js'
import { rankingLayers, wheatLayers, listRankingLayers, listPhotoInsets, listBadgeLayers, listBadgeTextInset } from './layers.js'
import cardBackground from './assets/ranking-background.png'
import listBackground from './assets/ranking-list-background.png'
import ribbon from './assets/img2.svg'
export interface SearchRankingCardProps {
  layout?: 'card' | 'list'
  title?: string
  subtitle?: string
  products?: SearchProduct[]
  onPress?: () => void
  onProductPress?: (p: { key: string }) => void
  className?: string
}
export function SearchRankingCard({
  layout = 'card',
  title,
  subtitle = '上榜回购3.9万',
  products = [],
  onPress,
  onProductPress,
  className,
}: SearchRankingCardProps) {
  const card = layout === 'card'
  const name = title ?? (card ? '酸奶人气榜' : '酸奶回购榜')
  if (!card) {
    return (
      <section {...componentMarkers(searchRankingCardMeta)} aria-label={name} className={['w-full px-9', className].filter(Boolean).join(' ')}>
        <div data-part="ranking-list-body" className="relative isolate flex items-start gap-9 overflow-hidden rounded-card pl-9 pr-6" style={{height:`calc(${vars.size['72']} + ${vars.size['44']} + ${vars.space['3']})`}}>
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-card">
            <img src={listBackground} alt="" aria-hidden className="h-full w-full object-fill"/>
            <ImageDim/>
          </div>
          <div className="relative flex h-full shrink-0 flex-col items-center gap-18" style={{width:vars.searchRankingCard.listTitleWidth}}>
            <span className="relative shrink-0" style={{width:vars.searchRankingCard.listTypeWidth,height:`calc(${vars.size['20']} + ${vars.size['1']})`}}>
              <LayeredImage layers={[...listBadgeLayers]}/>
              <span className="absolute text-inverse" style={{inset:listBadgeTextInset,font:vars.text.header['11']}}>人气榜</span>
            </span>
            <div className="relative flex w-full flex-col items-center gap-9">
              <span className="w-full text-center type-header-16 text-primary">{name}</span>
              <Button size="ranking" gradient="search-ranking-card.action-bg" textColor="search-ranking-card.action-text" onPress={onPress}>查看榜单</Button>
            </div>
          </div>
          <div className="relative grid shrink-0 gap-6" style={{
            gridTemplateColumns:`repeat(2,calc(${vars.searchRankingCard.thumbnailSize} + ${vars.searchRankingCard.thumbnailSize} + ${vars.space['6']})) ${vars.searchRankingCard.thumbnailSize}`,
            gridTemplateRows:`repeat(2,${vars.searchRankingCard.thumbnailSize})`,
            paddingTop:`calc(${vars.space['9']} - ${vars.size['0-5']})`,
            paddingBottom:`calc(${vars.space['9']} - ${vars.size['0-5']})`,
          }}>
            {products.slice(0,4).map((product,index)=>(
              <OptionalPressable key={product.key} aria-label={`第${index+1}名，${product.title}`} data-theme="light" data-ddmc-theme-support="light-only" onPress={onProductPress&&(()=>onProductPress({key:product.key}))} className={['relative block min-w-0 overflow-hidden rounded-6 bg-card',index<2?'row-span-2':''].join(' ')}>
                <span className="absolute" style={{inset:listPhotoInsets[index]}}>
                  <img src={product.image} alt={product.title} className="h-full w-full object-cover"/>
                </span>
                <span aria-hidden className="absolute left-0 top-0 h-24" style={{width:`calc(${vars.size['20']} + ${vars.size['2']})`}}><LayeredImage layers={[...(listRankingLayers[index]??[])]}/></span>
              </OptionalPressable>
            ))}
          </div>
        </div>
      </section>
    )
  }
  return (
    <section {...componentMarkers(searchRankingCardMeta)} aria-label={name} className={['relative isolate flex flex-col overflow-hidden rounded-card',className].filter(Boolean).join(' ')} style={{width:vars.searchRankingCard.width,height:vars.searchPromotionCard.cardHeight}}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-card">
        <img src={cardBackground} alt="" aria-hidden className="h-full w-full object-fill"/>
        <ImageDim/>
      </div>
      <div className="relative flex w-full shrink-0 flex-col items-center gap-9">
        <span className="relative inline-flex h-20 items-start justify-center" style={{width:vars.searchRankingCard.typeWidth}}>
          <img src={ribbon} alt="" aria-hidden className="absolute inset-0 h-full w-full"/>
          <span className="relative pt-3 text-inverse" style={{font:vars.searchRankingCard.typeText}}>人气榜</span>
        </span>
        <OptionalPressable onPress={onPress} className="relative flex w-full flex-col items-center gap-6 text-center">
          <span className="relative isolate text-primary" style={{font:vars.searchRankingCard.titleText}}>
            <span aria-hidden className="absolute bottom-0 left-0 right-0 h-6" style={{backgroundImage:withImageDim(vars.searchRankingCard.titleUnderline)}}/>
            <span className="relative">{name}</span>
          </span>
          <span style={{font:vars.searchRankingCard.subtitleText,color:vars.searchRankingCard.subtitleColor}}>{subtitle}</span>
          <span aria-hidden className="pointer-events-none absolute left-0 top-0 h-44 w-full"><LayeredImage layers={wheatLayers}/></span>
        </OptionalPressable>
      </div>
      <div className="relative grid w-full min-w-0 grid-cols-3 gap-3 p-9">
        {products.slice(0,4).map((product,index)=>(
          <OptionalPressable key={product.key} aria-label={`第${index+1}名，${product.title}`} data-theme="light" data-ddmc-theme-support="light-only" onPress={onProductPress&&(()=>onProductPress({key:product.key}))} className={['relative block min-w-0 overflow-hidden rounded-6 bg-card',index===0?'col-span-3':''].join(' ')}>
            <img src={product.image} alt={product.title} className="aspect-square h-full w-full object-cover"/>
            <span aria-hidden className="absolute left-0 top-0 h-24" style={{width:`calc(${vars.size['20']} + ${vars.size['2']})`}}><LayeredImage layers={[...(rankingLayers[index]??[])]}/></span>
          </OptionalPressable>
        ))}
      </div>
    </section>
  )
}
