import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentCampaignCardMeta} from './payment-campaign-card.meta.js'
export const paymentCampaignCardContract = defineContract({
 ...paymentCampaignCardMeta,label:"支付购后专题",layer:'biz',status:'draft',
 summary:"支付后的专题导购与双商品推荐，专题图与商品由调用方提供",source:'packages/biz/src/payment-campaign-card',
 figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:61332'},
 props:z.object({artwork:z.string().optional().meta({label:'完整专题插画（含固定标题和按钮），商品保持组件渲染'}),title:z.string().optional().meta({label:'专题标题'}),subtitle:z.string().optional().meta({label:'专题副标题'}),backgroundImage:z.string().optional().meta({label:'专题背景图'}),products:z.array(z.object({key:z.string().meta({label:'商品标识'}),title:z.string().meta({label:'商品名称'}),image:z.string().meta({label:'商品图'}),price:z.string().meta({label:'价格'}),originalPrice:z.string().optional().meta({label:'原价'}),tag:z.string().optional().meta({label:'营销标签'})})).max(2).optional().meta({label:'推荐商品'})}),callbacks:[{name:'onPress',label:'查看专题'},{name:'onProductPress',label:'查看商品',payload:z.object({key:z.string().meta({label:'商品标识'})})},{name:'onCartPress',label:'加购商品',payload:z.object({key:z.string().meta({label:'商品标识'})})}],
 variants:[{"name": "default", "label": "专题与两件商品", "props": {}}]
})
