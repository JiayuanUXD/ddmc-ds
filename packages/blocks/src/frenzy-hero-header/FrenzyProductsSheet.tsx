import { useState, type CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, Pressable, Sheet, withImageDim } from '@ddmc-ds/ui'
import { FrenzyCountdown, FrenzyProductCard, type FrenzyProductCardProps } from '@ddmc-ds/biz'
import flashTitle from './assets/flash-panel-title.svg'
import flashSky from './assets/flash-panel-sky.jpg'
import mindTitle from './assets/mind-panel-title.svg'
import mindRadish from './assets/mind-panel-radish.webp'
import mindFade from './assets/mind-panel-fade.svg'
import { flashPanelLayers } from './layers.js'
import './frenzy-products-sheet.css'

export type PanelProduct = FrenzyProductCardProps & { id: string; tab: string; sellingPoint: string; originPrice: string; discountLabel?: string }
interface Props {
 kind: 'flash' | 'mind'
 products: PanelProduct[]
 remainingMilliseconds: number
 onClose: () => void
 onProductPress?: (payload: { id: string }) => void
 onBuyPress?: (payload: { id: string }) => void
}
/** 会场私有商品面板，复用共享Sheet的滚动锁、焦点管理和关闭行为。 */
export function FrenzyProductsSheet({ kind, products, remainingMilliseconds, onClose, onProductPress, onBuyPress }: Props) {
 const [category, setCategory] = useState('rec')
 const flash = kind === 'flash'
 const categories = [{ key: 'rec', label: '全部' }, { key: 'veg', label: '蔬菜豆制品' }, { key: 'meat', label: '肉禽蛋' }, { key: 'fruit', label: '水果鲜花' }, { key: 'seafood', label: '水产海鲜' }, { key: 'dairy', label: '乳品烘焙' }]
 const visible = category === 'rec' ? products : products.filter(p => p.tab === category)
 return <Sheet visible title={flash ? '限时抢特价' : '省心价'} height="max85" onClose={onClose}
  className={`frenzy-products-sheet frenzy-products-sheet-${kind}`}
  headerContent={<span style={{ display: 'flex', alignItems: 'center', gap: vars.space['3'], color: flash ? vars.color.text.inverse : vars.color.text.primary }}>
   {flash && <span aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: withImageDim(`url(${JSON.stringify(flashSky)})`), backgroundSize: '100% 1852.95%', backgroundPosition: 'center 5%' }} />}
   {flash && <span aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
    <span style={{ position: 'absolute', ...flashPanelLayers.smallCover, background: vars.frenzySection.panelHeaderBlue, filter: `blur(${vars.frenzySection.panelHeaderBlur})` }} />
    <span style={{ position: 'absolute', ...flashPanelLayers.titleCover, backgroundImage: vars.frenzySection.panelHeaderWash, filter: `blur(${vars.frenzySection.panelHeaderBlur})` }} />
    <span style={{ position: 'absolute', inset: 0, backgroundImage: vars.frenzySection.panelHeaderFade }} />
   </span>}
   <span style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: vars.space['3'] }}>
    <img src={flash ? flashTitle : mindTitle} alt={flash ? '限时抢特价' : '省心价'} style={{ display: 'block', flexShrink: 0 }} />
    {flash ? <><span style={{ font: vars.text.standard['14'] }}>仅剩</span><span style={{ '--frenzy-countdown-bg': vars.frenzySection.panelCountdownBg, '--frenzy-countdown-separator': vars.color.text.inverse } as CSSProperties}><FrenzyCountdown remainingMilliseconds={remainingMilliseconds} /></span></> :
     <span style={{ font: vars.text.header['11'], color: vars.color.text.inverse, background: vars.color.price.default, borderRadius: vars.radius['4'], paddingInline: vars.space['4'], paddingBlock: vars.space['1'] }}>省心价 闭眼买</span>}
   </span>
  </span>}>
  {!flash && <>
   <div style={{ padding: `${vars.space['2']} ${vars.space['9']} ${vars.space['3']}` }}>
    <div style={{ position: 'relative', borderRadius: vars.radius.card, background: vars.color.status.errorSubtle, padding: `${vars.space['6']} ${vars.space['9']} ${vars.space['9']}`, overflow: 'hidden' }}>
     <p style={{ position: 'relative', margin: 0, maxWidth: '100%', width: vars.frenzySection.panelIntroTextWidth, font: vars.text.header['12'], color: vars.color.text.primary }}>省心价，是叮咚精选部分民生商品，推出的稳定低价承诺。让您<span style={{ color: vars.color.price.default }}>省心省力，无需比价、闭眼选购</span></p>
     <img src={mindFade} alt="" style={{ position: 'absolute', right: 0, top: 0, pointerEvents: 'none' }} />
     <img src={mindRadish} alt="" style={{ position: 'absolute', right: vars.space['9'], bottom: 0, width: vars.frenzySection.panelRadishWidth, height: vars.frenzySection.panelRadishHeight, pointerEvents: 'none' }} />
    </div>
   </div>
   <nav aria-label="省心价商品分类" style={{ display: 'flex', gap: vars.space['9'], padding: `${vars.space['6']} ${vars.space['9']}`, overflowX: 'auto', scrollbarWidth: 'none' }}>
    {categories.map(item => <Pressable key={item.key} aria-pressed={category === item.key} onPress={() => setCategory(item.key)} style={{ flexShrink: 0, padding: `${vars.space['5']} ${vars.space['12']}`, borderRadius: vars.radius['9'], border: `${vars.size['0-5']} solid ${category === item.key ? vars.color.status.errorBorder : 'transparent'}`, background: category === item.key ? vars.color.status.errorSubtle : vars.color.bg.page, color: category === item.key ? vars.color.price.default : vars.color.text.secondary, font: category === item.key ? vars.text.header['12'] : vars.text.standard['12'] }}>{item.label}</Pressable>)}
   </nav>
  </>}
  <div style={{ display: 'flex', flexDirection: 'column', padding: `${flash ? vars.space['6'] : 0} ${vars.space['9']} ${vars.layout.safeArea.bottom}`, gap: flash ? vars.space['6'] : vars.space['9'], '--frenzy-list-width': '100%' } as CSSProperties}>
   {visible.map(({ id, tab: _tab, sellingPoint, originPrice, discountLabel, ...product }) => <FrenzyProductCard key={id} {...product} layout="list" listStyle={flash ? 'card' : 'flush'} subtitle={sellingPoint} originalPrice={originPrice} benefit={discountLabel} onPress={onProductPress && (() => onProductPress({ id }))} onBuyPress={onBuyPress && (() => onBuyPress({ id }))} />)}
   {visible.length === 0 && <p style={{ color: vars.color.text.tertiary, font: vars.text.standard['14'], textAlign: 'center', padding: vars.space['24'] }}>该分类暂无商品</p>}
  </div>
  <HomeIndicator className="pointer-events-none absolute inset-x-0 bottom-0 bg-transparent" />
 </Sheet>
}
