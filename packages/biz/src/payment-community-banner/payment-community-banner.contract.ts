import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {paymentCommunityBannerMeta} from './payment-community-banner.meta.js'
export const paymentCommunityBannerContract=defineContract({
 ...paymentCommunityBannerMeta,label:'支付社群领券',layer:'biz',status:'draft',summary:'整张运营切图资源位；未传图时保留空位，不重绘文案、按钮或底图',source:'packages/biz/src/payment-community-banner',figma:{file:'6dksV464M6HmGrNFG2Q52m',node:'4404:61377'},
 props:z.object({image:z.string().optional().meta({label:'完整社群运营图'}),alt:z.string().optional().meta({label:'图片替代说明'})}),callbacks:[{name:'onPress',label:'进入社群领券流程'}],variants:[{name:'default',label:'社群整图资源位',props:{}},{name:'empty',label:'未配置资源·空位',props:{}}]
})
