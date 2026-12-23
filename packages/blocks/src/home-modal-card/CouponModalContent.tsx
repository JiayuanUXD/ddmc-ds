import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { CouponCard } from '@ddmc-ds/biz'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import type { homeModalCardProps } from './home-modal-card.contract.js'
import skinTwoHeader from './assets/skin-two-header.png'
import skinThreeHeader from './assets/skin-three-header.png'
import foregroundImage from './assets/foreground.svg'
import foregroundTwo from './assets/foreground-two.svg'
import glow from './assets/glow.svg'
import highlightImage from './assets/highlight.png'
import './coupon-modal.css'

type Props = z.infer<typeof homeModalCardProps> & {
  onUsePress?: (payload: { couponId: string }) => void
  onVenuePress?: () => void
}

/** 券弹窗的皮肤零件只归属于首页弹窗楼层；券面保持复用主线 CouponCard。 */
export function CouponModalContent({ couponSkin: skin, title, subtitle, venueText, coupons, foreground, onUsePress, onVenuePress }: Props) {
  const illustrated = skin === 'two' || skin === 'three'
  return <section data-theme="light" data-coupon-skin={skin} aria-label={title} className="home-coupon-modal relative w-full" style={{ maxWidth: vars.homeCouponModal.width, borderRadius: skin === 'one' ? vars.homeCouponModal.radius : vars.radius['32'], background: skin === 'three' ? vars.color.bg.card : skin === 'two' ? vars.homeCouponModal.skinTwoBackground : vars.homeCouponModal.backgroundOverlay + ', ' + vars.homeCouponModal.background }}>
    {skin === 'three' && <img src={glow} alt="" className="pointer-events-none absolute max-w-none" style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }} />}
    {illustrated ? <div className="relative overflow-hidden" style={skin === 'two' ? { height: vars.homeCouponModal.skinTwoHeaderHeight } : undefined}><img src={skin === 'two' ? skinTwoHeader : skinThreeHeader} alt={skin === 'two' ? '专属红包，买得放心 省得实在' : '送您专属福利，心仪好物，优惠购入'} className="pointer-events-none relative block w-full" style={skin === 'two' ? { top: 'calc(-1 * ' + vars.space['9'] + ')' } : undefined} /></div> : <header className="relative flex flex-col items-center justify-center gap-6 px-16 text-inverse" style={{ height: vars.homeCouponModal.headerHeight }}>
      <h2 className="w-full text-center" style={{ font: vars.homeCouponModal.title }}>{title}</h2>
      <div className="flex items-center justify-center gap-6">
        {subtitle && <p className="type-standard-12">{subtitle}</p>}
        {venueText && <OptionalPressable onPress={onVenuePress} className="hit-area-min-y relative flex items-center rounded-full border px-6 type-standard-12" style={{ borderColor: vars.color.text.inverse }}><span>{venueText}</span><Icon name="Right 2" size={12} /></OptionalPressable>}
      </div>
    </header>}
    <div className="relative p-12">
      <div role="region" aria-label="可使用的优惠券" tabIndex={0} className="relative flex flex-col gap-6 overflow-y-auto overscroll-contain" style={{ minHeight: vars.homeCouponModal.listMinHeight, maxHeight: vars.homeCouponModal.listMaxHeight }}>
        {coupons.map(({ id, ...coupon }, index) => <div key={id} data-highlighted={illustrated && index === 0 || undefined} className="relative shrink-0 overflow-hidden rounded-card">
          {illustrated && index === 0 && <img src={highlightImage} alt="" className="pointer-events-none absolute inset-0 h-full w-full" />}
          <CouponCard {...coupon} scene="popup" button="use" onButtonPress={onUsePress && (() => onUsePress({ couponId: id }))} />
        </div>)}
        {coupons.length === 0 && <p className="p-24 text-center type-standard-14 text-inverse">暂无可用优惠券</p>}
      </div>
    </div>
    {foreground && skin !== 'three' && <img src={skin === 'two' ? foregroundTwo : foregroundImage} alt="" className="pointer-events-none absolute bottom-0 left-0" />}
  </section>
}
