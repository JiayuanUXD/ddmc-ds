import cold from '../cart-recommendations/assets/ice.svg'
import hotpot from './assets/hotpot.png'
import sodaBundle from './assets/soda-bundle.png'
import sourceChild0 from './assets/bundle-0.png'
import sourceChild1 from './assets/bundle-1.png'
import sourceChild2 from './assets/bundle-2.png'
import sourceChild3 from './assets/bundle-3.png'
import sourceChild4 from './assets/bundle-4.png'
import sourceChild5 from './assets/bundle-5.png'
import flowers from '../../../../content/assets/cart/flowers.png'
import flower1 from '../../../../content/assets/cart/bundle-flower-1.png'
import flower2 from '../../../../content/assets/cart/bundle-flower-2.png'
import flower3 from '../../../../content/assets/cart/bundle-flower-3.png'
import flower4 from '../../../../content/assets/cart/bundle-flower-4.png'
import clearanceBackground from '../../../../content/assets/cart/clearance-background.png'
import {useState} from 'react'
import productImage from '../../../../content/assets/cart/product-yuanqi.png'
import type {Demo} from '@ddmc-ds/ui'
import {vars} from '@ddmc-ds/tokens'
import {CartProductCard} from './CartProductCard.js'
import {cartProductCardContract,cartProductCardProps} from './cart-product-card.contract.js'
function DeliveryStates({name}:{name:string}){
 const props=cartProductCardProps.parse(cartProductCardContract.variants!.find(v=>v.name===name)!.props)
 const [checked,setChecked]=useState(false)
 return <div className="flex flex-col" style={{width:vars.layout.screen.width,gap:vars.space['16']}}><div><div className="type-standard-12 text-secondary">未勾选</div><CartProductCard {...props} image={productImage} checked={false}/></div><div><div className="type-standard-12 text-secondary">已勾选</div><CartProductCard {...props} image={productImage} checked={true}/></div><div><div className="type-standard-12 text-secondary">点击勾选查看变化</div><CartProductCard {...props} image={productImage} checked={checked} onCheckChange={({checked})=>setChecked(checked)}/></div></div>
}
function ExtendedExample({name}:{name:string}){
 const props=cartProductCardProps.parse(cartProductCardContract.variants!.find(v=>v.name===name)!.props)
 const [checked,setChecked]=useState(props.checked)
 const [quantity,setQuantity]=useState(props.quantity)
 return <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...props} image={name==='bundle'?flowers:productImage} checked={checked} quantity={quantity} bundleSummary={props.bundleSummary?{...props.bundleSummary,images:[flower1,flower2,flower3,flower4]}:undefined} clearance={props.clearance?{...props.clearance,background:clearanceBackground}:undefined} onCheckChange={({checked})=>setChecked(checked)} onQuantityChange={({value})=>setQuantity(value)}/></div>
}
function SourceCardExample({name,onSimilarPress,onBundlePress,onReselectPress}:{name:string;onSimilarPress?:()=>void;onBundlePress?:()=>void;onReselectPress?:()=>void}){
 const props=cartProductCardProps.parse(cartProductCardContract.variants!.find(v=>v.name===name)!.props)
 const [checked,setChecked]=useState(props.checked);const [quantity,setQuantity]=useState(props.quantity)
 const hotpotKind=props.quantityMode==='fixed';const [action,setAction]=useState('')
 return <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...props} image={props.bundleSummary?(hotpotKind?hotpot:sodaBundle):productImage} unit="/份" imageBadge={props.imageBadge?cold:undefined} imageBadgeLabel={undefined} checked={checked} quantity={quantity} bundleSummary={props.bundleSummary?{...props.bundleSummary,images:[sourceChild0,sourceChild1,sourceChild2,sourceChild3,sourceChild4,sourceChild5]}:undefined} clearance={props.clearance?{...props.clearance,background:clearanceBackground}:undefined} onCheckChange={({checked})=>setChecked(checked)} onQuantityChange={({value})=>setQuantity(value)} onSimilarPress={()=>{onSimilarPress?.();setAction('已选择找相似入口，具体商品由业务提供')}} onBundlePress={()=>{onBundlePress?.();setAction('已选择组合明细入口')}} onReselectPress={()=>{onReselectPress?.();setAction('已选择组合重选入口')}}/>{action&&<span role="status" className="type-standard-11 text-secondary">{action}</span>}</div>
}
function UnavailableExample({variant,onCloseRecommendations,onRecommendationPress,onReplacementPress,onReplacementClose}:{variant:'recommendations'|'replacement';onCloseRecommendations?:()=>void;onRecommendationPress?:(payload:{index:number})=>void;onReplacementPress?:()=>void;onReplacementClose?:()=>void}) {
 const [closed,setClosed]=useState(false)
 const [replaced,setReplaced]=useState(false)
 const [preview,setPreview]=useState<number|null>(null)
 return <div className="bg-card rounded-card" style={{width:vars.layout.screen.width}}><CartProductCard title="元气森林气泡水乳酸菌味 1瓶" image={productImage} price={replaced?'23.9':'28.9'} unit={replaced?'/份':'/盒'} quantity={1} checked={false} available={replaced}
  similarRecommendations={variant==='recommendations'&&!closed?[{image:productImage,price:'88'},{image:productImage,price:'8.9'},{image:productImage,price:'8.99'}]:undefined}
  replacement={variant==='replacement'&&!closed&&!replaced?{image:productImage,title:'元气森林气泡水乳酸菌味 1瓶',price:'23.9',unit:'/份'}:undefined}
  onCloseRecommendations={()=>{setClosed(true);onCloseRecommendations?.()}} onRecommendationPress={({index})=>{setPreview(index);onRecommendationPress?.({index})}} onReplacementClose={()=>{setClosed(true);onReplacementClose?.()}} onReplacementPress={()=>{setReplaced(true);onReplacementPress?.()}}/>{preview!==null&&<p className="type-standard-12 text-secondary">相似商品{preview+1}：由业务接入详情</p>}</div>
}
export const demos:Demo[]=[{name:'unavailable-recommendations',label:'失效品·更多相似推荐',render:()=> <UnavailableExample variant="recommendations" onCloseRecommendations={()=>{}} onRecommendationPress={()=>{}}/>},{name:'unavailable-replacement',label:'失效品·一键替换',render:()=> <UnavailableExample variant="replacement" onReplacementPress={()=>{}} onReplacementClose={()=>{}}/>},
{name:'default',label:'普通商品',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...cartProductCardProps.parse(cartProductCardContract.variants![0].props)} image={productImage} unit="/份" onPress={()=>{}} onCheckChange={()=>{}} onQuantityChange={()=>{}}/></div>},
{name:'delivery',label:'配送信息',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...cartProductCardProps.parse(cartProductCardContract.variants![1].props)} image={productImage} unit="/份" onPress={()=>{}} onCheckChange={()=>{}} onQuantityChange={()=>{}}/></div>},
{name:'unselected',label:'未勾选',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...cartProductCardProps.parse(cartProductCardContract.variants![2].props)} image={productImage} unit="/份" onPress={()=>{}} onCheckChange={()=>{}} onQuantityChange={()=>{}}/></div>},
{name:'multi-tags',label:'多行营销信息',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...cartProductCardProps.parse(cartProductCardContract.variants![3].props)} image={productImage} unit="/份"/></div>},
{name:'estimated',label:'预估到手价',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...cartProductCardProps.parse(cartProductCardContract.variants![4].props)} image={productImage} unit="/份"/></div>},
{name:'per-item',label:'每件到手价',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartProductCard {...cartProductCardProps.parse(cartProductCardContract.variants![5].props)} image={productImage} unit="/份"/></div>},
{name:'delivery-cross-warehouse-instant',label:'跨仓即时达：未勾选 / 已勾选',render:()=> <DeliveryStates name="delivery-cross-warehouse-instant"/>},
{name:'delivery-next-day',label:'明日送达：未勾选 / 已勾选',render:()=> <DeliveryStates name="delivery-next-day"/>},
{name:'delivery-today-only',label:'仅今日：未勾选 / 已勾选',render:()=> <DeliveryStates name="delivery-today-only"/>},
{name:'delivery-presale',label:'预售：未勾选 / 已勾选',render:()=> <DeliveryStates name="delivery-presale"/>},
{name:'delivery-cross-warehouse-half-day',label:'跨仓半日达：未勾选 / 已勾选',render:()=> <DeliveryStates name="delivery-cross-warehouse-half-day"/>},
{name:'attached-exchange',label:'附属换购·固定数量',render:()=> <ExtendedExample name="attached-exchange"/>},
{name:'bundle',label:'组合装·子品摘要',render:()=> <ExtendedExample name="bundle"/>},
{name:'buy-one-get-one',label:'买一赠一标签',render:()=> <ExtendedExample name="buy-one-get-one"/>},
{name:'discount-reference',label:'满折·灰色售价与预估价',render:()=> <ExtendedExample name="discount-reference"/>},
{name:'complete-information',label:'完整信息·配件、清仓与随心订',render:()=> <ExtendedExample name="complete-information"/>}
,{name:"figma-73808",label:"普通品·单行信息",render:()=> <SourceCardExample name="figma-73808" onSimilarPress={()=>{}} onBundlePress={()=>{}} onReselectPress={()=>{}}/>},{name:"figma-73807",label:"普通品·完整信息",render:()=> <SourceCardExample name="figma-73807"/>},{name:"figma-74319",label:"普通品·单行失效",render:()=> <SourceCardExample name="figma-74319"/>},{name:"figma-73898",label:"火锅品·单行·有效",render:()=> <SourceCardExample name="figma-73898"/>},{name:"figma-34936",label:"火锅品·多行·有效",render:()=> <SourceCardExample name="figma-34936"/>},{name:"figma-75365",label:"火锅品·单行·失效",render:()=> <SourceCardExample name="figma-75365"/>},{name:"figma-75343",label:"火锅品·多行·失效",render:()=> <SourceCardExample name="figma-75343"/>},{name:"figma-74136",label:"组合品·单行·有效",render:()=> <SourceCardExample name="figma-74136"/>},{name:"figma-73805",label:"组合品·多行·有效",render:()=> <SourceCardExample name="figma-73805"/>},{name:"figma-75923",label:"组合品·单行·失效",render:()=> <SourceCardExample name="figma-75923"/>},{name:"figma-75903",label:"组合品·多行·失效",render:()=> <SourceCardExample name="figma-75903"/>},{name:"figma-74318",label:"换购·已达门槛",render:()=> <SourceCardExample name="figma-74318"/>},{name:"figma-75413",label:"换购·未达门槛",render:()=> <SourceCardExample name="figma-75413"/>}]
