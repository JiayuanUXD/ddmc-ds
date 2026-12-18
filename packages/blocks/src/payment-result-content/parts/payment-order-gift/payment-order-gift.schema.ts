import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentOrderGiftMeta} from './payment-order-gift.meta.js'
export const paymentOrderGiftContract = defineContract({
 ...paymentOrderGiftMeta,label:"N单有礼",layer:'biz',status:'draft',
 summary:"支付后的连续下单奖励进度，显示券或赠品、到账与解锁状态，不计算资格",source:'packages/biz/src/payment-order-gift',
 figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:59083'},
 props:z.object({title:z.string().optional().meta({label:'活动标题'}),progressLabel:z.string().optional().meta({label:'进度文案'}),countdownLabel:z.string().optional().meta({label:'剩余时间文案'}),steps:z.array(z.object({key:z.string().meta({label:'奖励标识'}),kind:z.enum(['coupon','gift']).meta({label:'奖励类型'}),amount:z.string().optional().meta({label:'券金额'}),label:z.string().meta({label:'进度状态说明'}),status:z.enum(['received','unlock','locked']).meta({label:'奖励状态'})})).min(1).max(4).meta({label:'奖励节点'})}),callbacks:[{name:'onRulesPress',label:'查看活动规则'}],
 variants:[{"name": "default", "label": "新人下单有礼·第一单已到账", "props": {"steps": [{"key": "first", "kind": "coupon", "amount": "8.9", "label": "已到账", "status": "received"}, {"key": "second", "kind": "coupon", "amount": "10", "label": "完单解锁", "status": "unlock"}, {"key": "third", "kind": "gift", "label": "第3单", "status": "locked"}, {"key": "fourth", "kind": "coupon", "amount": "12.88", "label": "第4单", "status": "locked"}]}}, {"name": "progress", "label": "后续奖励进度", "props": {"steps": [{"key": "first", "kind": "coupon", "amount": "8.9", "label": "已到账", "status": "received"}, {"key": "second", "kind": "coupon", "amount": "10", "label": "完单解锁", "status": "received"}, {"key": "third", "kind": "gift", "label": "第3单", "status": "locked"}, {"key": "fourth", "kind": "coupon", "amount": "12.88", "label": "第4单", "status": "locked"}]}}]
})
