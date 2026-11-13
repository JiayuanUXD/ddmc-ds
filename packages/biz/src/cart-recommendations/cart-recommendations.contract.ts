import {z} from 'zod'
import {defineContract,placeholderImage} from '@ddmc-ds/ui/contracts'
import {productCardContract} from '../product-card/product-card.contract.js'
import {cartRecommendationsMeta} from './cart-recommendations.meta.js'
const item={layout:'double-col',image:placeholderImage('推荐商品',174,174),title:'请改为商品真实标题请改为商品真实标题请',price:'38.76',titleTags:['new'],rankBanner:'xxx类型xxx榜第1名',benefitPoint:'利益点｜利益点｜利益点',star:true,mktTags:[{type:'green',text:'明日送达'},{type:'save',text:'省1.8元'}],orderCount:'2.1万人已下单'}
export const cartRecommendationsContract=defineContract({...cartRecommendationsMeta,label:'购物车猜你喜欢',layer:'biz',status:'draft',summary:'由通用商品卡组合的双列推荐区域',source:'packages/biz/src/cart-recommendations',props:z.object({title:z.string().optional().meta({label:'推荐区标题'}),items:z.array(productCardContract.props).meta({label:'推荐商品列表'})}),callbacks:[{name:'onItemPress',label:'查看推荐商品',payload:z.object({index:z.number().meta({label:'商品序号'})})},{name:'onCartPress',label:'加购推荐商品',payload:z.object({index:z.number().meta({label:'商品序号'})})}],variants:[{name:'default',label:'双列推荐',props:{items:[item,item,item,item]}}]})
