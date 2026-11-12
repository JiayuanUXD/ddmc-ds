import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzySectionTitleMeta } from './frenzy-section-title.meta.js'
import logo from './assets/mind-price-logo.svg'
export interface FrenzySectionTitleProps { title?: string; badge?: string; moreText?: string; onMorePress?: () => void }
export function FrenzySectionTitle({ title = '省心价', badge, moreText = '查看全部', onMorePress }: FrenzySectionTitleProps) {
 return <div {...componentMarkers(frenzySectionTitleMeta)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: vars.size['18'], paddingLeft: vars.space['6'], paddingRight: vars.space['9'], gap: vars.space['9'] }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['3'], minWidth: 0 }}>
   {title === '省心价' ? <img src={logo} alt="省心价" style={{ display: 'block', flexShrink: 0 }} /> : <span style={{ font: vars.text.header['14'], color: vars.color.text.primary }}>{title}</span>}
   {badge && <span style={{ font: vars.text.standard['11'], background: vars.frenzySection.titleBadgeBg, color: vars.color.price.default, paddingInline: vars.space['3'], paddingBlock: vars.space['1'], borderRadius: vars.radius['3'], whiteSpace: 'nowrap' }}>{badge}</span>}
  </div>
  <OptionalPressable onPress={onMorePress} style={{ display: 'flex', alignItems: 'center', flexShrink: 0, gap: vars.space['3'], font: vars.text.standard['12'], color: vars.color.text.secondary }}>{moreText}<Icon name="Right 2" size={12} /></OptionalPressable>
 </div>
}
