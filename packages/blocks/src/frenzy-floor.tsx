import flashTitle from './frenzy-flash-sale/assets/title.svg'
import flashBanner from './frenzy-flash-sale/assets/banner.png'
import flashBackground from './frenzy-flash-sale/assets/background.svg'
import { vars } from '@ddmc-ds/tokens'
import { FrenzyCountdown, FrenzyProductCard, FrenzySectionTitle, type FrenzyProductCardProps } from '@ddmc-ds/biz'

interface FloorProps {
 kind: 'flash' | 'mind'
 title: string
 badge?: string
 remainingMilliseconds?: number
 banner?: string
 products: FrenzyProductCardProps[]
 onMorePress?: () => void
 onProductPress?: (payload: { index: number }) => void
 onBuyPress?: (payload: { index: number }) => void
}
/** 两个频道楼层共享横滑布局，不另建第三个公开组件。 */
export function FrenzyFloor({ kind, title, badge, remainingMilliseconds = 0, banner, products, onMorePress, onProductPress, onBuyPress }: FloorProps) {
 return <section aria-label={title} style={{ width: vars.frenzySection.width, maxWidth: '100%', marginInline: 'auto', borderRadius: vars.radius.card, overflow: 'hidden', background: vars.color.bg.card, backgroundImage: kind === 'mind' ? `${vars.frenzySection.warmWash}, ${vars.frenzySection.wash}` : `url(${JSON.stringify(flashBackground)})`, backgroundSize: '100% 100%', paddingTop: kind === 'mind' ? vars.space['6'] : 0 }}>
  {kind === 'mind' ? <FrenzySectionTitle title={title} badge={badge} onMorePress={onMorePress} /> : <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', height: vars.frenzySection.headerHeight }}>
   <div style={{ flexShrink: 0, paddingLeft: vars.space['9'], paddingTop: vars.space['6'], display: 'flex', flexDirection: 'column', gap: vars.space['3'] }}><img src={flashTitle} alt={title} style={{ display: 'block' }} /><FrenzyCountdown remainingMilliseconds={remainingMilliseconds} /></div>
   <img src={banner ?? flashBanner} alt="本场活动" style={{ width: vars.frenzySection.bannerWidth, height: vars.frenzySection.bannerHeight, objectFit: 'cover', minWidth: 0 }} />
  </div>}
  <div aria-label="横滑商品列表" style={{ display: 'flex', alignItems: 'flex-start', gap: vars.space['3'], overflowX: 'auto', overflowY: 'hidden', paddingLeft: vars.space['3'], paddingTop: kind === 'mind' ? vars.space['6'] : 0 }}>
   {products.map((p, index) => <div key={index} style={{ flexShrink: 0 }}><FrenzyProductCard {...p} layout="compact" onPress={onProductPress && (() => onProductPress({ index }))} onBuyPress={onBuyPress && (() => onBuyPress({ index }))} /></div>)}
  </div>
 </section>
}
