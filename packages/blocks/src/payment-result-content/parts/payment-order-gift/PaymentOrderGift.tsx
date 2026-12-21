import {vars} from '@ddmc-ds/tokens'
import {Icon,OptionalPressable} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import './payment-order-gift.css'
import {paymentOrderGiftMeta} from './payment-order-gift.meta.js'
import couponReceived from '../payment-result-header/assets/coupon-received.png'
import couponPending from '../payment-result-header/assets/coupon-pending.png'
import giftReceived from '../payment-result-header/assets/gift-received.png'
import giftPending from '../payment-result-header/assets/gift-pending.png'
export interface PaymentGiftStep {key:string;kind:'coupon'|'gift';amount?:string;label:string;status:'received'|'unlock'|'locked'}
export interface PaymentOrderGiftProps{title?:string;progressLabel?:string;countdownLabel?:string;steps:PaymentGiftStep[];onRulesPress?:()=>void}
function GiftAmount({amount}:{amount?:string}){
 const [integer,decimal]=amount?.split('.')??[]
 const smallDecimal=integer&&integer.length>1&&decimal
 return <span className="inline-flex items-baseline whitespace-nowrap"><span className="type-price-10">¥</span><span className="type-price-16">{smallDecimal?integer:amount}</span>{smallDecimal&&<span className="type-price-10">.{decimal}</span>}</span>
}
export function PaymentOrderGift({title='新人下单有礼',progressLabel,countdownLabel='2天12:30:20',steps,onRulesPress}:PaymentOrderGiftProps){
 return <section {...componentMarkers(paymentOrderGiftMeta)} className="rounded-card bg-card py-9">
 <div className="flex items-center justify-between px-9" style={{height:vars.size['16']}}><h3 className="type-header-14 text-price m-0">{title}{progressLabel&&<span className="ml-6" style={{font:vars.text.price['12Medium']}}>{progressLabel.split('/')[0]}{progressLabel.includes('/')&&<span style={{color:vars.paymentOrderGift.received}}>/{progressLabel.split('/').slice(1).join('/')}</span>}</span>}</h3><OptionalPressable onPress={onRulesPress} className="relative hit-area-min-y inline-flex items-center bg-transparent p-0 type-standard-12" style={{color:vars.paymentOrderGift.rules}}>{countdownLabel} 规则<Icon name="Right 2" size={12}/></OptionalPressable></div>
 <ol className="payment-order-gift__steps relative flex list-none p-0 m-0 mt-9" style={{height:`calc(${vars.size['44']} + ${vars.size['5']})`}}>
 {steps.slice(0,4).map(step=><li key={step.key} className="relative flex-1 min-w-0 flex flex-col items-center gap-3">
 <div className="rounded-full flex shrink-0 items-center justify-center" data-part="reward-pill" style={{width:vars.paymentOrderGift.pillWidth,height:vars.paymentOrderGift.pillHeight,background:vars.color.status.errorSubtle,color:step.status==='received'?vars.paymentOrderGift.received:vars.color.price.default}}><img src={step.kind==='gift'?(step.status==='received'?giftReceived:giftPending):(step.status==='received'?couponReceived:couponPending)} alt="" className="size-28 shrink-0"/>{step.kind==='gift'?<span className="type-header-12 whitespace-nowrap">赠品</span>:<GiftAmount amount={step.amount}/>}</div>
 <span className={step.status==='received'?'flex items-center type-standard-10 text-disabled':'flex items-center type-standard-10 text-primary'}>{step.status==='received'?<Icon name="Check 1" size={12}/>:null}{step.label}</span>
 </li>)}
 </ol></section>
}
