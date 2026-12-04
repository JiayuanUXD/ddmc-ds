import {vars} from '@ddmc-ds/tokens'
import type {Demo} from '@ddmc-ds/ui'
import {PaymentOrderGift} from './PaymentOrderGift.js'
import {PaymentInteractionExample} from '../payment-result-header/PaymentInteractionExample.js'
import {giftSteps} from './example.js'
export const demos:Demo[]=[{name:'default',label:'新人·到账、完单解锁和后续订单',render:()=> <div data-theme="light" className="p-9" style={{width:vars.layout.screen.width,flexShrink:0}}><PaymentOrderGift steps={giftSteps}/></div>},{name:'progress',label:'后续进度·由业务方提供',render:()=> <div data-theme="light" className="p-9" style={{width:vars.layout.screen.width,flexShrink:0}}><PaymentOrderGift progressLabel="2/3" steps={giftSteps.map((s,i)=>i<2?{...s,status:'received',label:'已到账'}:s)}/></div>},{name:'wired',label:'规则入口',render:()=> <PaymentInteractionExample><PaymentOrderGift steps={giftSteps} onRulesPress={()=>'新人下单有礼规则'}/></PaymentInteractionExample>}]
