import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, LayeredImage, OptionalPressable, Tag } from '@ddmc-ds/ui'
import type { FrenzyProductCardProps } from './FrenzyProductCard.js'
import lowPriceIcon from '../product-card/assets/tag-low-price-icon.svg'
import buy from './assets/list-buy.svg'
import progressTrack from './assets/progress-track.svg'
import channelFooter from './assets/channel-footer.svg'
import channelFooterWide from './assets/channel-footer-wide.svg'
import { mindFooterLayers } from './layers.js'

/** 列表布局的内部渲染；对外契约仍归 FrenzyProductCard。 */
export function FrenzyListCard({ image, title, price, originalPrice, unit, benefit, tags = [], subtitle,
  listStyle = 'flush', priceType = 'regular', outOfStock = false, campaignStock = 'available', badge,
  progress, limitLabel, orderCompleted = false, onPress, onBuyPress, onRemindPress, onSimilarPress }: FrenzyProductCardProps) {
  const payload = { title, price }
  const exclusive = priceType !== 'regular'
  const unavailable = outOfStock || (priceType === 'channel' && campaignStock === 'sold-out')
  const muted = unavailable || orderCompleted
  const imageSize = listStyle !== 'card' && exclusive && !outOfStock ? vars.frenzyProductCard.listImageSize : vars.frenzyProductCard.regularImageSize
  const [integer, fraction] = price.split('.')
  const progressPercent = campaignStock === 'sold-out' ? 100 : Math.max(0, Math.min(1, progress?.value ?? 0)) * 100
  const label = priceType === 'mind' ? '省心价' : priceType === 'channel' ? '频道专享价' : ''
  return <>
    <div style={{ position: 'relative', flexShrink: 0, width: imageSize, height: imageSize, background: vars.color.bg.card, borderRadius: vars.radius['6'], overflow: 'hidden' }}>
      <OptionalPressable onPress={onPress && (() => onPress(payload))} aria-label={`查看${title}`} style={{ display: 'block', textAlign: 'left', width: '100%', height: '100%' }}>
        <img src={image} alt={onPress ? '' : title} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', opacity: outOfStock ? vars.frenzyProductCard.imageMutedOpacity : undefined }} />
      </OptionalPressable>
      {priceType === 'mind' ? <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: vars.size['28'], pointerEvents: 'none' }}><LayeredImage layers={mindFooterLayers} /><span style={{ position: 'absolute', left: '39.8305%', top: '44.3754%', color: vars.color.price.default, font: vars.text.standard['10'], whiteSpace: 'nowrap' }}>省心价 闭眼买</span></div> : exclusive && <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: vars.size['18'], display: 'flex', justifyContent: 'center', alignItems: 'center', pointerEvents: 'none', color: vars.color.price.default, font: vars.text.standard['10'], backgroundImage: `url(${JSON.stringify(outOfStock ? channelFooterWide : channelFooter)})`, backgroundSize: '100% 100%' }}>频道专享价</div>}
      {outOfStock && <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: vars.space['9'], pointerEvents: 'none' }}>
        {([['到货提醒', 'Notice', onRemindPress], ['找相似', 'Search', onSimilarPress]] as const).map(([text, icon, callback]) => <OptionalPressable key={text} onPress={callback && (() => callback(payload))} aria-label={`${text}：${title}`} style={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: vars.space['3'], width: vars.frenzyProductCard.reminderWidth, height: vars.frenzyProductCard.reminderHeight, background: vars.color.bg.card, color: vars.color.text.secondary, borderRadius: vars.radius.full, font: vars.text.standard['10'] }}><Icon name={icon} size={12} />{text}</OptionalPressable>)}
      </div>}
    </div>
    <div style={{ position: 'relative', flex: 1, minWidth: 0, height: imageSize, paddingTop: listStyle === 'card' ? vars.space['6'] : vars.space['3'], paddingBottom: listStyle === 'card' ? vars.space['6'] : 0, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['3'], minWidth: 0 }}>
        <OptionalPressable onPress={onPress && (() => onPress(payload))} aria-label={`查看${title}`} className="hit-area-min-y before:translate-y-12 relative" style={{ textAlign: 'left', font: vars.text.header['14'], color: vars.color.text.primary, whiteSpace: 'normal', overflowWrap: 'anywhere' }}><span style={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{title}</span></OptionalPressable>
        {subtitle && <div style={{ font: vars.text.standard['11'], color: vars.color.text.tertiary, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{subtitle}</div>}
        <div style={{ display: 'flex', gap: vars.space['3'], alignItems: 'center', height: vars.size['16'], overflow: 'hidden', whiteSpace: 'nowrap' }}>
          {priceType === 'channel' && !outOfStock && progress && <div role="progressbar" aria-label="抢购进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressPercent)} aria-valuetext={campaignStock === 'sold-out' ? '已抢光' : progress.text} style={{ position: 'relative', flexShrink: 0, overflow: 'hidden', width: vars.frenzyProductCard.progressWidth, height: vars.size['16'], display: 'flex', alignItems: 'center', borderRadius: vars.radius.full, color: vars.color.text.inverse, font: vars.text.standard['11'] }}>
            <span aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${JSON.stringify(progressTrack)})`, backgroundSize: '100% 100%' }} />
            <span data-progress-fill aria-hidden="true" style={{ position: 'absolute', inset: 0, background: campaignStock === 'sold-out' ? vars.color.status.errorBorder : vars.color.price.default, borderRadius: vars.radius.full, width: `${progressPercent}%` }} />
            <span style={{ position: 'relative', paddingLeft: vars.space['8'] }}>{campaignStock === 'sold-out' ? '已抢光' : progress.text}</span>
          </div>}
          {limitLabel && <Tag color="red" size="14" variant="outline" className="shrink-0 !py-0"><span style={{ font: vars.text.standard['11'] }}>{limitLabel}</span></Tag>}
          {tags.map((tag, i) => <span key={`${tag}-${i}`} style={{ display: 'inline-flex', flexShrink: 0, height: vars.size['16'], alignItems: 'center' }}>
            {/^近\s*\d+\s*天低价$/.test(tag) ? <Tag size="14" tone={{ bg: 'color.status.error-subtle', border: 'color.status.error-border', text: 'color.price.default' }} className="shrink-0 !py-0"><span style={{ display: 'inline-flex', alignItems: 'center', gap: vars.space['1'], font: vars.text.standard['11'] }}><img src={lowPriceIcon} alt="" style={{ display: 'block', width: vars.size['8'], height: vars.size['12'], flexShrink: 0 }} />{tag}</span></Tag> : (i === 0 && tag.includes('折')) || /买\s*\d+\s*[赠送]\s*\d+/.test(tag) ? <>
              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: vars.size['16'], height: '100%', borderRadius: `${vars.radius['3']} 0 0 ${vars.radius['3']}`, background: vars.color.price.default, color: vars.color.text.inverse, font: vars.text.header['11'] }}>{tag.includes('折') ? '折' : '赠'}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', height: '100%', boxSizing: 'border-box', border: `${vars.size['0-5']} solid ${vars.productCard.promoTextBorder}`, borderLeft: 0, borderRadius: `0 ${vars.radius['3']} ${vars.radius['3']} 0`, paddingInline: vars.space['3'], color: vars.color.price.default, background: vars.color.bg.card, font: vars.text.standard['11'] }}>{tag}</span>
            </> : <Tag key={`${tag}-${i}`} color={i === 0 ? 'red' : 'neutral'} size="14" className="shrink-0 !py-0" tone={i === 0 ? undefined : { bg: 'color.bg.card', border: 'product-image-tag.border-gray', text: 'color.text.tertiary' }}><span style={{ font: vars.text.standard['11'] }}>{tag}</span></Tag>}
          </span>)}
        </div>
      </div>
      <div style={{ position: 'relative', height: vars.frenzyProductCard.priceAreaHeight, flexShrink: 0 }}>
        <div style={{ position: 'absolute', inset: 0, opacity: muted ? vars.opacity.disabled : undefined }}>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: vars.size['18'], height: vars.size['36'], display: 'flex', alignItems: 'center', backgroundImage: vars.frenzyProductCard.listPriceGradient, borderRadius: vars.radius['9'], color: vars.color.text.inverse }}>
            <div style={{ paddingLeft: vars.space['6'], paddingRight: vars.frenzyProductCard.listBuyWidth, minWidth: 0, display: 'flex', alignItems: 'baseline', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              {label && <span style={{ font: vars.text.standard['10'] }}>{label}</span>}
              <span aria-label={`疯抢价 ${price} 元${unit ?? ''}`} style={{ font: vars.text.price['24'] }}><span style={{ font: vars.text.price['12'] }}>¥</span>{integer}{fraction && <span style={{ font: vars.text.price['14'] }}>.{fraction}</span>}</span>
              <span style={{ font: vars.text.standard['11'], opacity: vars.frenzyProductCard.listSecondaryOpacity }}>{unit}</span>
              {originalPrice && <del style={{ marginLeft: vars.space['3'], font: vars.text.standard['12'], opacity: vars.frenzyProductCard.listSecondaryOpacity }}>¥{originalPrice}</del>}
            </div>
          </div>
          {benefit && <span style={{ position: 'absolute', top: 0, left: vars.space['6'], paddingInline: vars.space['3'], background: vars.frenzySection.chipBg, color: vars.frenzySection.chipText, borderRadius: vars.radius['3'], font: vars.text.standard['11'], whiteSpace: 'nowrap' }}>{benefit}</span>}
          <OptionalPressable onPress={!unavailable && onBuyPress ? () => onBuyPress(payload) : undefined} aria-label={`抢购${title}`} aria-disabled={unavailable || undefined} className="hit-area-min-y" style={{ position: 'absolute', right: 0, bottom: 0, width: vars.frenzyProductCard.listBuyWidth, height: vars.size['36'] }}>
            <img src={buy} alt="抢" style={{ display: 'block' }} />
          </OptionalPressable>
        </div>
        {badge && <span style={{ position: 'absolute', right: 0, top: 0, pointerEvents: 'none' }}><Badge {...badge} /></span>}
      </div>
    </div>
  </>
}
