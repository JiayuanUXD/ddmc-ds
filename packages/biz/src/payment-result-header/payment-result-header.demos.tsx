import type {Demo} from '@ddmc-ds/ui'
import {PaymentResultHeader} from './PaymentResultHeader.js'
import {PaymentModuleDemo} from './PaymentModuleDemo.js'
import {PaymentResultReview} from './PaymentResultReview.js'
import {PaymentInteractionExample} from './PaymentInteractionExample.js'
export const demos:Demo[]=[
 {name:'pickup-member',label:'会员自提·返白头部与攻略',render:()=> <PaymentModuleDemo member><PaymentResultHeader variant="pickup" appearance="member" showOrder={false}/></PaymentModuleDemo>},
 {name:'default',label:'普通·送达及订单入口',render:()=> <PaymentModuleDemo><PaymentResultHeader/></PaymentModuleDemo>},
 {name:'member',label:'会员·反白文字',render:()=> <PaymentModuleDemo member><PaymentResultHeader variant="member"/></PaymentModuleDemo>},
 {name:'pickup',label:'自提·自提码及攻略',render:()=> <PaymentModuleDemo><PaymentResultHeader variant="pickup" showOrder={false}/></PaymentModuleDemo>},
 {name:'guest-no-order',label:'普通·订单入口在按钮区',render:()=> <PaymentModuleDemo><PaymentResultHeader showOrder={false}/></PaymentModuleDemo>},
 {name:'member-no-order',label:'会员·订单入口在按钮区',render:()=> <PaymentModuleDemo member><PaymentResultHeader variant="member" showOrder={false}/></PaymentModuleDemo>},
 {name:'large',label:'大字版',render:()=> <PaymentModuleDemo><PaymentResultHeader largeText/></PaymentModuleDemo>},
 {name:'wired',label:'回调交互',render:()=> <PaymentInteractionExample><PaymentResultHeader onBackPress={()=>'返回购物车'} onOrderPress={()=>'查看订单'} onPickupGuidePress={()=>'自提攻略'}/></PaymentInteractionExample>},
 {name:'composition',label:'八类组件组合审查',render:()=> <PaymentResultReview/>}
]
