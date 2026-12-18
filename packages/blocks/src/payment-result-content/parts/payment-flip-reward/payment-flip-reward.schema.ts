import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentFlipRewardMeta} from './payment-flip-reward.meta.js'
export const paymentFlipRewardContract = defineContract({
 ...paymentFlipRewardMeta,label:"支付惊喜翻牌",layer:'biz',status:'draft',
 summary:"支付完成后的三张翻牌机会展示，奖励结果由业务方提供",source:'packages/biz/src/payment-flip-reward',
 figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:61300'},
 props:z.object({showGuide:z.boolean().optional().meta({label:'未翻牌时显示三次点击动效引导'}),chances:z.number().int().nonnegative().optional().meta({label:'翻牌次数'}),revealedKey:z.string().optional().meta({label:'已翻牌标识'}),rewardAmount:z.string().optional().meta({label:'券面额'}),rewardThreshold:z.string().optional().meta({label:'券门槛说明'}),rewardActionLabel:z.string().optional().meta({label:'奖励操作文案'}),rewardText:z.string().optional().meta({label:'后端奖励文案'})}),callbacks:[{name:'onRewardPress',label:'使用已领取奖励',payload:z.object({key:z.string().meta({label:'牌面标识'})})},{name:'onSelect',label:'选择翻牌',payload:z.object({key:z.string().meta({label:'牌面标识'})})},{name:'onRulesPress',label:'查看规则'}],
 variants:[{"name": "available", "label": "有翻牌机会", "props": {"chances": 1}}, {"name": "revealed", "label": "已翻牌结果", "props": {"chances": 0, "revealedKey": "2", "rewardText": "超值3元饮料立减券"}}]
})
