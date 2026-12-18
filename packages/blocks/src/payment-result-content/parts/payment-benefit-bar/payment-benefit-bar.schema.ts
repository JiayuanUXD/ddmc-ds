import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentBenefitBarMeta} from './payment-benefit-bar.meta.js'
export const paymentBenefitBarContract = defineContract({
 ...paymentBenefitBarMeta,label:"绿卡权益",layer:'biz',status:'draft',
 summary:"绿卡权益省钱、返现金额与开卡好礼提示，独立于支付头部和按钮区",source:'packages/biz/src/payment-benefit-bar',
 figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:61283'},
 props:z.object({appearance:z.enum(['guest','member']).optional().meta({label:'用户外观'}),savings:z.string().optional().meta({label:'绿卡省钱金额'}),cashback:z.string().optional().meta({label:'本单返现金额'}),membershipNotice:z.string().optional().meta({label:'开卡好礼说明'}),membershipAmount:z.string().optional().meta({label:'开卡权益金额，单独使用金色'}),membershipNoticeSuffix:z.string().optional().meta({label:'金额后的说明'})}),callbacks:[{name:'onMembershipPress',label:'查看开卡好礼'}],
 variants:[{"name": "default", "label": "双条买返", "props": {"savings": "5.31", "cashback": "1.3"}}, {"name": "savings", "label": "仅绿卡省钱", "props": {"savings": "5.31"}}, {"name": "cashback", "label": "仅返现", "props": {"cashback": "1.3"}}, {"name": "welcome", "label": "开卡好礼提示", "props": {"membershipNotice": "绿卡开卡成功！您有价值199.99元好礼待查看"}}, {"name": "all", "label": "开卡提示＋双买返", "props": {"membershipNotice": "绿卡开卡成功！您有好礼待查看", "savings": "5.31", "cashback": "1.3"}}, {"name": "empty", "label": "无权益不占位", "props": {}}]
})
