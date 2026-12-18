import type {CSSProperties} from 'react'
import {vars} from '@ddmc-ds/tokens'
import {Button} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {appendBadgeLayer} from './layers.js'
import './payment-action-group.css'
import {paymentActionGroupMeta} from './payment-action-group.meta.js'
import appendArt from '../payment-result-header/assets/append-radish.png'
import appendBadge from '../payment-result-header/assets/append-badge.png'
import pointsIcon from '../payment-result-header/assets/points-icon.png'
export type PaymentActionLayout='points-append'|'order-append'|'points-only'|'append-only'|'order-only'
export interface PaymentActionGroupProps {
 appearance?:'guest'|'member'
 layout?:PaymentActionLayout
 points?:string
 showAppendBadge?:boolean
 onPointsPress?:()=>void
 onOrderPress?:()=>void
 onAppendPress?:()=>void
}
export function PaymentActionGroup({appearance='guest',layout='points-append',points='114',showAppendBadge=true,onPointsPress,onOrderPress,onAppendPress}:PaymentActionGroupProps){
 const member=appearance==='member'
 const showPoints=layout==='points-append'||layout==='points-only'
 const showOrder=layout==='order-append'||layout==='order-only'
 const showAppend=layout==='points-append'||layout==='order-append'||layout==='append-only'
 return <div {...componentMarkers(paymentActionGroupMeta)} className="flex items-end justify-center pt-9 pb-6" style={{gap:`calc(${vars.space['24']} + ${vars.space['6']})`,...(member?{'--button-neutral-border':vars.color.text.inverse}:{})} as CSSProperties}>
 {(showPoints||showOrder)&&<div className="shrink-0" style={{width:vars.paymentActionGroup.buttonWidth}}><Button size="large" variant="neutral" fullWidth textColor={member?(showPoints?'payment-result-header.member-text':'color.text.inverse'):'color.text.primary'} onPress={showPoints?onPointsPress:onOrderPress}>{showPoints?<span className="flex items-center justify-center"><img src={pointsIcon} alt="" className="size-20"/>领<span style={{color:vars.productCard.tagOrangeText}}>{points}</span>积分</span>:'查看订单'}</Button></div>}
 {showAppend&&<div className="relative shrink-0" style={{width:vars.paymentActionGroup.buttonWidth}}><Button className="payment-action-group__append" size="large" fullWidth onPress={onAppendPress}><span className="payment-action-group__append-content"><img src={appendArt} alt=""/><span>追加商品</span></span></Button>{showAppendBadge&&<img src={appendBadge} alt="免配送费" className="absolute right-0 pointer-events-none" style={{...appendBadgeLayer,width:vars.paymentActionGroup.badgeWidth,height:`calc(${vars.size['24']} + ${vars.size['2']})`}}/>}</div>}
 </div>
}
