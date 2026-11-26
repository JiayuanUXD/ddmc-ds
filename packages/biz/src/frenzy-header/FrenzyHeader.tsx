import { vars } from '@ddmc-ds/tokens'
import { Badge, Icon, OptionalPressable, type BadgeData } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyHeaderMeta } from './frenzy-header.meta.js'
import logo from './assets/logo.svg'
import tagline from './assets/tagline-bg.svg'
export interface FrenzyHeaderProps {
 badge?: BadgeData
 onBackPress?: () => void
 onCartPress?: () => void
 onSharePress?: () => void
 onMorePress?: () => void
}
/** 频道品牌导航；状态栏由页面骨架提供。 */
export function FrenzyHeader({ badge, onBackPress, onCartPress, onSharePress, onMorePress }: FrenzyHeaderProps) {
 return <nav {...componentMarkers(frenzyHeaderMeta)} aria-label="疯抢频道导航" style={{ width: '100%', height: vars.navBar.height, boxSizing: 'border-box', paddingInline: vars.space['9'], display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: vars.space['3'], background: vars.color.price.default }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['3'], minWidth: 0 }}>
   <OptionalPressable aria-label="返回" onPress={onBackPress} className="hit-area-min-y"><Icon name="Left 2" size={24} className="icon-inverse" /></OptionalPressable>
   <span style={{ padding: `${vars.space['2']} ${vars.space['3']} ${vars.space['2']} ${vars.space['2']}`, flexShrink: 0 }}><img src={logo} alt="今日疯抢" style={{ display: 'block' }} /></span>
   <span style={{ position: 'relative', minWidth: 0, overflow: 'hidden' }}><img src={tagline} alt="" style={{ display: 'block' }} /><span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', font: vars.text.header['12'], color: vars.color.text.inverse, whiteSpace: 'nowrap' }}>特价爆款 一网打尽</span></span>
  </div>
  <div style={{ display: 'flex', gap: vars.space['9'], flexShrink: 0 }}>
   {([{ label: '购物车', icon: 'Cart2', action: onCartPress }, { label: '分享', icon: 'Share2', action: onSharePress }, { label: '更多', icon: 'More', action: onMorePress }] as const).map(item => <OptionalPressable key={item.label} aria-label={item.label} onPress={item.action} className="hit-area-min-y" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: vars.size['30'], height: vars.size['30'] }}><Icon name={item.icon} size={24} className="icon-inverse" />{item.label === '购物车' && badge && <span style={{ position: 'absolute', right: 0, top: 0 }}><Badge {...badge} /></span>}</OptionalPressable>)}
  </div>
 </nav>
}
