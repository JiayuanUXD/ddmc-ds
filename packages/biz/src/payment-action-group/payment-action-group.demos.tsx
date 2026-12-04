import type {Demo} from '@ddmc-ds/ui'
import {PaymentActionGroup} from './PaymentActionGroup.js'
import {PaymentModuleDemo} from '../payment-result-header/PaymentModuleDemo.js'
import {PaymentInteractionExample} from '../payment-result-header/PaymentInteractionExample.js'
export const demos:Demo[]=[
{name:'wired-order',label:'订单与追加回调',render:()=> <PaymentInteractionExample><PaymentActionGroup layout="order-append" onOrderPress={()=>'查看订单'} onAppendPress={()=>'追加商品'}/></PaymentInteractionExample>},
{name:"default",label:"普通·领积分＋追加商品",render:()=> <PaymentModuleDemo member={false}><PaymentActionGroup appearance="guest" layout="points-append"/></PaymentModuleDemo>},
{name:"guest-order-append",label:"普通·查看订单＋追加商品",render:()=> <PaymentModuleDemo member={false}><PaymentActionGroup appearance="guest" layout="order-append"/></PaymentModuleDemo>},
{name:"guest-points-only",label:"普通·只有领积分",render:()=> <PaymentModuleDemo member={false}><PaymentActionGroup appearance="guest" layout="points-only"/></PaymentModuleDemo>},
{name:"guest-append-only",label:"普通·只有追加商品",render:()=> <PaymentModuleDemo member={false}><PaymentActionGroup appearance="guest" layout="append-only"/></PaymentModuleDemo>},
{name:"guest-order-only",label:"普通·只有查看订单",render:()=> <PaymentModuleDemo member={false}><PaymentActionGroup appearance="guest" layout="order-only"/></PaymentModuleDemo>},
{name:"member-points-append",label:"会员返白·领积分＋追加商品",render:()=> <PaymentModuleDemo member={true}><PaymentActionGroup appearance="member" layout="points-append"/></PaymentModuleDemo>},
{name:"member-order-append",label:"会员返白·查看订单＋追加商品",render:()=> <PaymentModuleDemo member={true}><PaymentActionGroup appearance="member" layout="order-append"/></PaymentModuleDemo>},
{name:"member-points-only",label:"会员返白·只有领积分",render:()=> <PaymentModuleDemo member={true}><PaymentActionGroup appearance="member" layout="points-only"/></PaymentModuleDemo>},
{name:"member-append-only",label:"会员返白·只有追加商品",render:()=> <PaymentModuleDemo member={true}><PaymentActionGroup appearance="member" layout="append-only"/></PaymentModuleDemo>},
{name:"member-order-only",label:"会员返白·只有查看订单",render:()=> <PaymentModuleDemo member={true}><PaymentActionGroup appearance="member" layout="order-only"/></PaymentModuleDemo>},
{name:'wired',label:'领取积分与追加回调',render:()=> <PaymentInteractionExample><PaymentActionGroup onPointsPress={()=>'领取积分'} onAppendPress={()=>'追加商品'}/></PaymentInteractionExample>}
]
