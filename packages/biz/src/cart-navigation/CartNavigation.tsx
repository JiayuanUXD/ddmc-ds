import {useEffect,useState} from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Tag, Menu, GuideBubble } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { LocationBar } from '../location-bar/LocationBar.js'
import { cartNavigationMeta } from './cart-navigation.meta.js'
export interface CartNavigationProps {
 address: string
 frequentLabel?: string
 promotion?: string
 couponCount?: number
 menuVisible?:boolean
 guideText?:string
 onMenuClose?:()=>void
 onMenuSelect?:(payload:{key:string})=>void
 onGuidePress?:()=>void
 activeTab?: 'cart'|'frequent'
 onCartPress?:()=>void
 compact?: boolean
 managing?: boolean
 onAddressPress?: () => void
 onFrequentPress?: () => void
 onCouponPress?: () => void
 onManagePress?: () => void
}
/** 顶部导航只展示业务数据、发出操作意图，不自行领取优惠或更改购物车选择。 */
export function CartNavigation({address,frequentLabel='我常买',promotion,couponCount=0,activeTab='cart',onCartPress,menuVisible=false,guideText,onMenuClose,onMenuSelect,onGuidePress,compact=false,managing=false,onAddressPress,onFrequentPress,onCouponPress,onManagePress}:CartNavigationProps) {
 const [mounted,setMounted]=useState(false)
 useEffect(()=>setMounted(true),[])
 return <div {...componentMarkers(cartNavigationMeta)} className="flex flex-col min-w-0" style={{gap:vars.space['9']}}>
  {!compact && <LocationBar variant="cart" address={address} onAddressPress={onAddressPress}/>}
  <div className="flex flex-wrap items-center" style={{gap:vars.space['9']}}>
   <div className="flex min-w-0 flex-1 items-center" style={{gap:vars.space['18']}}>
    <OptionalPressable onPress={onCartPress} className={`relative hit-area-min-y bg-transparent p-0 whitespace-nowrap ${activeTab==='cart'?'type-header-18 text-primary':'type-standard-14 text-secondary'}`}>购物车</OptionalPressable>
    <OptionalPressable onPress={onFrequentPress} className="relative hit-area-min-y flex items-center bg-transparent p-0 text-secondary text-left" style={{gap:vars.space['3']}}>
     <span className={`whitespace-nowrap ${activeTab==='frequent'?'type-header-18 text-primary':'type-standard-14'}`}>{frequentLabel}</span>
     {/* 复用基础Tag的speech轮廓；左上角7吸附已有6，差1，按项目吸附规则。 */}
     {activeTab==='cart' && promotion && <Tag variant="solid" color="red" size="14" shape="speech" className="h-14">{promotion}</Tag>}
    </OptionalPressable>
   </div>
   {activeTab==='cart'&&<div className="flex shrink-0 items-center" style={{gap:vars.space['18']}}>
    <OptionalPressable onPress={onCouponPress} className="relative hit-area-min-y bg-transparent p-0 type-standard-14 text-secondary whitespace-nowrap text-left">优惠券({couponCount})</OptionalPressable>
    <OptionalPressable onPress={onManagePress} className="relative hit-area-min-y bg-transparent p-0 type-standard-14 text-secondary whitespace-nowrap text-left">{managing?'完成':'管理'}</OptionalPressable>
   </div>}
  </div>
  {guideText&&<div className="flex justify-end"><GuideBubble text={guideText} onPress={onGuidePress}/></div>}
  {mounted&&menuVisible&&onMenuClose&&<Menu visible items={[{key:'share',label:'分享',icon:'Share2'},{key:'delete',label:'删除',icon:'Trash can'}]} onSelect={onMenuSelect} onClose={onMenuClose} ariaLabel="购物车管理"/>}

 </div>
}
