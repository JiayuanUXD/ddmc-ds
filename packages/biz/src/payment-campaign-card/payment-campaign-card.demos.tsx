import {PaymentInteractionExample} from '../payment-result-header/PaymentInteractionExample.js'
import {vars} from '@ddmc-ds/tokens'
import type {Demo} from '@ddmc-ds/ui'
import {PaymentCampaignCard} from './PaymentCampaignCard.js'
import {paymentCampaignExample} from './example.js'
export const demos:Demo[]=[{name:'default',label:'鲜花专题·复用价格与加购组件',render:()=> <div data-theme="light" style={{width:vars.layout.screen.width,flexShrink:0}} className="p-9"><PaymentCampaignCard {...paymentCampaignExample}/></div>},{name:'wired',label:'回调交互预览',render:()=> <PaymentInteractionExample><PaymentCampaignCard {...paymentCampaignExample} onPress={()=>'专题详情'} onProductPress={({key})=>`商品详情：${key}`} onCartPress={({key})=>`加购确认：${key}`}/></PaymentInteractionExample>},{name:'single',label:'专题·一件商品',render:()=> <div data-theme="light" className="p-9" style={{width:vars.layout.screen.width,flexShrink:0}}><PaymentCampaignCard {...paymentCampaignExample} products={paymentCampaignExample.products.slice(0,1)}/></div>}]
