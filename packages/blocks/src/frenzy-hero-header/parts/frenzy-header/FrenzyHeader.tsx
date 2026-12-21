import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable, type BadgeData } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyHeaderMeta } from './frenzy-header.meta.js'
import brand from './assets/brand.svg'
export interface FrenzyHeaderProps {
 badge?: BadgeData
 onBackPress?: () => void
 onCartPress?: () => void
 onSharePress?: () => void
 onMorePress?: () => void
}
/** 频道品牌导航；状态栏由页面骨架提供。 */
export function FrenzyHeader({ badge, onBackPress, onCartPress, onSharePress, onMorePress }: FrenzyHeaderProps) {
 return <nav {...componentMarkers(frenzyHeaderMeta)} aria-label="疯抢频道导航" style={{ width: '100%', height: vars.navBar.height, boxSizing: 'border-box', paddingLeft: vars.space['9'], paddingRight: vars.space['12'], display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: vars.space['3'], background: `var(--frenzy-header-background, ${vars.color.price.default})` }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['6'], minWidth: 0 }}>
   <OptionalPressable aria-label="返回" onPress={onBackPress} className="hit-area-min relative"><Icon name="Left 2" size={24} className="icon-inverse" /></OptionalPressable>
   <img src={brand} alt="今日疯抢 特价爆款 一网打尽" style={{ display: 'block', minWidth: 0, maxWidth: '100%', flexShrink: 1, objectFit: 'contain', objectPosition: 'left' }} />
  </div>
  <div style={{ display: 'flex', gap: vars.space['16'], flexShrink: 0 }}>
   {([{ label: '购物车', icon: 'Cart2', action: onCartPress }, { label: '分享', icon: 'Share2', action: onSharePress }, { label: '更多', icon: 'More', action: onMorePress }] as const).map(item => <OptionalPressable key={item.label} aria-label={item.label} onPress={item.action} className="hit-area-min relative text-center" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: vars.size['30'], height: vars.size['30'] }}><Icon name={item.icon} size={24} className="icon-inverse" />{item.label === '购物车' && badge && <span style={{ position: 'absolute', right: 0, top: 0 }}><Badge {...badge} /></span>}</OptionalPressable>)}
  </div>
 </nav>
}
