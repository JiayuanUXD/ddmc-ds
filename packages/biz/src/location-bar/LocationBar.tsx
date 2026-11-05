import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { locationBarMeta } from './location-bar.meta.js'

export interface LocationBarProps {
  /** home=首页反白地址；cart=购物车配送地址 */
  variant?: 'home' | 'cart'
  address: string
  /** 首页可选站点胶囊；购物车不显示 */
  site?: string
  onAddressPress?: () => void
  addressPrefixLabel?: string
  className?: string
}
const markers = componentMarkers(locationBarMeta)

export function LocationBar({ variant = 'home', address, site, onAddressPress, addressPrefixLabel, className }: LocationBarProps) {
  const cart = variant === 'cart'
  return (
    <div {...markers} className={['flex min-w-0 flex-1 items-center', className].filter(Boolean).join(' ')} style={cart ? undefined : { height: vars.size['24'] }}>
      <OptionalPressable onPress={onAddressPress} className={['hit-area-min-y relative flex min-w-0 flex-1 items-center text-left', cart ? 'gap-4 type-standard-12 text-secondary' : 'gap-3'].join(' ')}>
        {cart ? <span className="shrink-0">{addressPrefixLabel ?? '配送至：'}</span> : <><span className="sr-only">{addressPrefixLabel ?? '收货地址：'}</span><Icon name="Location" size={16} className="icon-inverse shrink-0" /></>}
        <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap" style={cart ? undefined : { font: vars.locationBar.addressText, color: vars.color.text.inverse }}>{address}</span>
        {!cart && site && <span className="shrink-0 whitespace-nowrap rounded-3 px-3 py-1" style={{ backgroundColor: vars.locationBar.stationBadgeBg, font: vars.locationBar.siteText, color: vars.color.text.inverse }}>{site}</span>}
        <Icon name={cart ? 'Right 2' : 'Down 2'} size={12} className={cart ? 'shrink-0' : 'icon-inverse shrink-0'} />
      </OptionalPressable>
    </div>
  )
}
