import sourceCandidate from '../../../biz/src/cart-gift-card/assets/swimlane.png'
import hammer from '../../../biz/src/cart-gift-card/assets/legacy-hammer.jpg'
import sourceGift from '../../../biz/src/cart-gift-card/assets/activity-product.png'
import soldOut from '../../../biz/src/cart-gift-card/assets/sold-out-product.webp'
import cold from '../../../biz/src/cart-recommendations/assets/ice.svg'
import type {BlockContext} from '../define.js'
import {useState} from 'react'
import {vars} from '@ddmc-ds/tokens'
import type {Demo} from '@ddmc-ds/ui'
import {cartExchangeBlock} from './index.js'
import {cartExchangeDef} from './cart-exchange.contract.js'
import sauce from './assets/sauce.png'
import soda from './assets/soda.png'
import eggs from './assets/eggs.png'
import yogurt from './assets/yogurt.png'
const items=[{id:'exchange-sauce',title:'海鲜捞汁升级版的海鲜酱油500ml',image:sauce,price:'19.9',originPrice:'20.89',discount:'7折',maxQuantity:1},{id:'exchange-soda',title:'元气森林气泡水1瓶',image:soda,price:'6.9',originPrice:'8.89',discount:'7.5折',maxQuantity:1},{id:'exchange-eggs',title:'土鸡蛋 500g',image:eggs,price:'20.99',originPrice:'128.89',discount:'8折',maxQuantity:1},{id:'exchange-yogurt',title:'卡士酸奶1瓶',image:yogurt,price:'6.9',originPrice:'8.89',discount:'8.5折',maxQuantity:1}]
function Example({variant}:{variant:string}){
 const initial=cartExchangeBlock.props.parse(cartExchangeDef.variants!.find(v=>v.name===variant)!.props)
 const [state,setState]=useState({quantities:initial.quantities,checkedIds:initial.checkedIds})
 const ctx:BlockContext={id:'exchange-'+variant,emit:()=>{},handler:name=>name==='change'?(...args:[payload?:unknown])=>setState(cartExchangeDef.events![0].payload.parse(args[0])):undefined}
 return <div style={{width:vars.layout.screen.width}}>{cartExchangeBlock.render({...initial,...state,items:variant.startsWith('figma-')?initial.items.map(item=>({...item,image:sourceCandidate})):items,gifts:initial.gifts?.map(gift=>({...gift,image:gift.title.includes('小锤')?hammer:sourceGift,imageFit:gift.title.includes('小锤')?'cover' as const:gift.imageFit,imageBadge:cold,imageBadgeLabel:undefined,soldOutSummary:gift.soldOutSummary?{...gift.soldOutSummary,images:[soldOut,soldOut]}:undefined}))},ctx)}</div>
}
export const demos:Demo[]=[{name:'default',label:'未达门槛',render:()=> <Example variant="default"/>},{name:'unqualified-added',label:'未达门槛已加购',render:()=> <Example variant="unqualified-added"/>},{name:'qualified',label:'达标已勾选',render:()=> <Example variant="qualified"/>},{name:'limit',label:'换购数量上限',render:()=> <Example variant="limit"/>},{name:'figma-swimlane',label:'新版·换购泳道商卡',render:()=> <Example variant="figma-swimlane"/>},{name:"figma-floor-57442",label:"全场换购·未加购·未达门槛",render:()=> <Example variant="figma-floor-57442"/>},{name:"figma-floor-57440",label:"全场换购·已加购·未达门槛",render:()=> <Example variant="figma-floor-57440"/>},{name:"figma-floor-57439",label:"全场换购·已加购·达标",render:()=> <Example variant="figma-floor-57439"/>},{name:"figma-floor-145037",label:"全场满赠·有效",render:()=> <Example variant="figma-floor-145037"/>},{name:"figma-floor-145036",label:"全场满赠·未达门槛",render:()=> <Example variant="figma-floor-145036"/>},{name:"figma-floor-145035",label:"全场满赠·已赠完",render:()=> <Example variant="figma-floor-145035"/>},{name:"figma-floor-145034",label:"全场满赠·多种赠完",render:()=> <Example variant="figma-floor-145034"/>}]
