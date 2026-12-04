import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentSceneBackgroundMeta} from './payment-scene-background.meta.js'
export const paymentSceneBackgroundContract = defineContract({
 ...paymentSceneBackgroundMeta,label:"支付场景背景",layer:'biz',status:'draft',
 summary:"支付结果页普通和会员背景层，不包含状态、按钮、商卡或系统状态栏",source:'packages/biz/src/payment-scene-background',
 figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:56717'},
 props:z.object({variant:z.enum(['guest','member']).optional().meta({label:'场景类型'})}),callbacks:[],
 variants:[{"name": "default", "label": "普通场景", "props": {"variant": "guest"}}, {"name": "member", "label": "会员场景", "props": {"variant": "member"}}]
})
