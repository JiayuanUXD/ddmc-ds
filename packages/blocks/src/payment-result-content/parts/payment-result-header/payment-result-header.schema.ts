import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentResultHeaderMeta} from './payment-result-header.meta.js'
export const paymentResultHeaderContract = defineContract({
 ...paymentResultHeaderMeta,label:"支付成功头部",layer:'biz',status:'draft',
 summary:"支付成功标题、返回与订单入口、送达或自提说明；按钮区与会员权益独立组合",source:'packages/biz/src/payment-result-header',
 figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:61224'},
 props:z.object({appearance:z.enum(['guest','member']).optional().meta({label:'文字外观，自提可使用会员返白'}),variant:z.enum(['guest','member','pickup']).optional().meta({label:'头部场景'}),showOrder:z.boolean().optional().meta({label:'是否在右上角展示订单入口'}),deliveryText:z.string().optional().meta({label:'履约说明'}),pickupCode:z.string().optional().meta({label:'自提码'}),largeText:z.boolean().optional().meta({label:'大字版'})}),callbacks:[{name:'onBackPress',label:'返回购物车'},{name:'onOrderPress',label:'查看订单'},{name:'onPickupGuidePress',label:'自提攻略'}],
 variants:[{name:"pickup-member",label:"会员自提·返白",props:{variant:"pickup",appearance:"member",showOrder:false}},{"name": "default", "label": "普通用户", "props": {}}, {"name": "member", "label": "会员用户", "props": {"variant": "member"}}, {"name": "pickup", "label": "自提", "props": {"variant": "pickup", "showOrder": false}}, {"name": "guest-no-order", "label": "普通·订单入口在按钮区", "props": {"showOrder": false}}, {"name": "member-no-order", "label": "会员·订单入口在按钮区", "props": {"variant": "member", "showOrder": false}}, {"name": "large", "label": "大字版", "props": {"largeText": true}}]
})
