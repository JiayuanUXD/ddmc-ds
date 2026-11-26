import { UnavailableContent } from './unavailable-content.js'
import {vars} from '@ddmc-ds/tokens'
import {ProductImage,Icon,OptionalPressable,SelectButtonOption,Stepper,Tag,TitleTag} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {Price} from '../price/Price.js'
import {cartProductCardMeta} from './cart-product-card.meta.js'
import {DeliveryInfo,type CartDelivery} from './delivery-info.js'
export interface CartProductCardProps {
 similarRecommendations?:{image:string;price:string;title?:string}[]
 replacementVisible?:boolean
 replacement?:{image:string;title:string;price:string;unit?:string}|null
 onCloseRecommendations?:()=>void;onRecommendationPress?:(payload:{index:number})=>void;onReplacementPress?:()=>void;onReplacementClose?:()=>void
 title:string;image:string;price:string;unit?:string;originPrice?:string;spec?:string;benefitTag?:string;deliveryText?:string;quantity:number;checked:boolean
 delivery?:CartDelivery
 deliveryPromise?:{type:'today-only'|'next-day';selectedText?:string}
 imageFit?:'contain'|'cover'
 unavailableAction?:'similar'|'quantity';available?:boolean;eligible?:boolean;quantityMode?:'stepper'|'fixed';unavailableText?:string
 onSimilarPress?:()=>void;onBundlePress?:()=>void;onReselectPress?:()=>void
 variant?:'standard'|'attached';imageBadge?:string;imageBadgeLabel?:string;titleBadge?:'meiQiLin'|'buyerSelect'|'new';sourceText?:string;promiseText?:string;processingText?:string;accessoryText?:string;mutedPrice?:boolean
 showPrice?:boolean;bundleSummary?:{placement?:'below'|'content';images:string[];label:string;status?:'default'|'partial-invalid'|'processing-invalid'}
 clearance?:{rule:string;stock:string;recovered:string;background?:string}
 subscription?:{price:string;description:string}
 marketingTags?:{text:string;detail?:string;tone?:'promotion'|'notice'|'history'}[]
 estimatedPrice?:string;estimateLabel?:string;priceChangeText?:string
 onPress?:()=>void
 onCheckChange?:(payload:{checked:boolean})=>void
 onQuantityChange?:(payload:{value:number})=>void
}
const redTone={text:'color.price.default',border:'color.status.error-border'} as const
const tidy=(value:string)=>value.replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')
/** 业务标签、组合装、清仓等为可叠加的具名区域；不根据展示文案计算优惠。 */
export function CartProductCard({quantity,checked,onPress,onCheckChange,onQuantityChange,onSimilarPress,onBundlePress,onReselectPress,available=true,eligible=true,quantityMode='stepper',unavailableAction='similar',unavailableText='补货中',...item}:CartProductCardProps){
 if (!available && (item.similarRecommendations?.length || (item.replacement && item.replacementVisible !== false))) return <div {...componentMarkers(cartProductCardMeta)}><UnavailableContent {...item} replacement={item.replacementVisible===false?null:item.replacement} quantity={quantity} checked={checked} unavailableText={unavailableText} onSimilarPress={onSimilarPress}/></div>
 const attached=item.variant==='attached'
 const imageSize=attached?vars.cartExchange.selectedImageSize:vars.cartItemGroup.imageSize
 const separateEstimate=Boolean(item.mutedPrice&&item.estimatedPrice&&quantityMode!=='fixed')
 const summaryInContent=item.bundleSummary?.placement==='content'
 const summary=item.bundleSummary&&<div className="flex flex-col rounded-9" style={{marginTop:summaryInContent?`calc(${vars.space['6']} + ${vars.size['14']})`:vars.space['9'],minHeight:item.bundleSummary.status&&item.bundleSummary.status!=='default'?vars.size['36']:undefined,marginLeft:summaryInContent?0:`calc(${vars.size['24']} + ${vars.space['6']} + ${vars.cartItemGroup.imageSize} + ${vars.space['9']})`,padding:vars.space['3'],background:vars.color.bg.page}}><div className="flex items-center justify-between" style={{gap:vars.space['3']}}><div className="flex min-w-0 flex-1 overflow-hidden">{item.bundleSummary.images.map((image,index)=><img key={index} src={image} alt={`组合子品${index+1}`} className="object-cover rounded-3 shrink-0" style={{width:vars.size['20'],height:vars.size['20']}}/>)}</div>{!item.bundleSummary.status||item.bundleSummary.status==='default'?<OptionalPressable onPress={onBundlePress} className="relative hit-area-min-y inline-flex shrink-0 items-center bg-transparent p-0 type-standard-11 text-tertiary text-left">{item.bundleSummary.label}<Icon name="Right 2" size={12}/></OptionalPressable>:<><span className="type-standard-12 text-secondary">{item.bundleSummary.status==='processing-invalid'?'处理方式失效':'部分商品失效'}</span><OptionalPressable onPress={onReselectPress} className="relative hit-area-min-y shrink-0 whitespace-nowrap rounded-full type-standard-11 text-price bg-transparent text-left" style={{border:`${vars.size['0-5']} solid ${vars.color.status.errorBorder}`,paddingLeft:vars.space['6'],paddingRight:vars.space['6']}}>重选</OptionalPressable></>}</div></div>
 const rich=Boolean(item.sourceText||item.processingText||item.accessoryText||item.clearance)
 return <div {...componentMarkers(cartProductCardMeta)} className="isolate flex flex-col min-w-0" style={{padding:vars.space['9'],paddingBottom:summaryInContent?0:vars.space['12']}}>
  <div className="flex items-start min-w-0" style={{gap:vars.space['9']}}>
   <div className="flex shrink-0 items-center" style={{gap:attached?`calc(${vars.space['24']} - ${vars.space['3']})`:vars.space['6']}}>
    <SelectButtonOption selectionMode="multiple" state={!available||!eligible?'disabled':checked?'selected':'unselected'} onPress={available&&eligible&&onCheckChange?()=>onCheckChange({checked:!checked}):undefined} aria-label={`勾选${item.title}`} className="z-sticky"/>
    <ProductImage src={item.image} alt={item.title} size={attached?'medium':'large'} fit={item.imageFit} available={available&&eligible} statusText={available?'未达门槛':unavailableText} badgeImage={item.imageBadge} badgeLabel={item.imageBadgeLabel} onPress={onPress}/>

   </div>
   <div className="flex-1 min-w-0 flex flex-col justify-between" style={{minHeight:imageSize,gap:vars.space['6']}}>
    <OptionalPressable onPress={available?onPress:undefined} aria-label={item.title} className="relative flex w-full flex-col items-start text-left bg-transparent p-0" style={{gap:vars.space['6'],minHeight:vars.size['44']}}><span className={`type-standard-14 line-clamp-2 block ${available?'text-primary':'text-disabled'}`}>{attached&&<><Tag size="14" tone={{...redTone,bg:'tag.bg-red-subtle'}} className="h-14 align-middle">换购</Tag>{' '}</>}{item.titleBadge&&<>{item.titleBadge==='buyerSelect'?<Tag size="14" variant="solid" color="green">买手严选</Tag>:<TitleTag type={item.titleBadge}/>}{' '}</>}{item.title}</span>
     {item.sourceText&&<span className="type-standard-11" style={{color:vars.cartProductCard.deliveryBlue}}>{item.sourceText}</span>}
     <DeliveryInfo slot="source" text={item.deliveryText} delivery={item.delivery} checked={checked}/>
     {item.deliveryPromise?<DeliveryInfo slot="promise" delivery={item.deliveryPromise} checked={checked}/>:item.promiseText&&<DeliveryInfo slot="promise" text={item.promiseText} checked={checked}/>}
     {item.processingText&&<span className="inline-flex items-center self-start rounded-6 type-standard-11 text-secondary" style={{padding:vars.space['3'],background:vars.color.bg.page}}>{item.processingText}<Icon name="Down" size={12}/></span>}
     {item.accessoryText&&<span className="type-standard-11 text-tertiary">{item.accessoryText}</span>}
     {!!item.marketingTags?.length&&<div data-part="marketing-tags" className="flex flex-wrap items-center" style={{gap:vars.space['6']}}>{item.marketingTags.map((tag,index)=><Tag key={index} className="h-14 shrink-0" size="14" tone={tag.tone==='history'?{text:'product-card.order-count-text',border:'product-card.green-cashback-border'}:redTone}><span className="inline-flex items-center"><span>{tag.text}</span>{tag.detail&&<><span aria-hidden className="type-standard-9" style={{color:vars.color.status.errorBorder}}>｜</span><span>{tag.detail}</span></>}</span></Tag>)}</div>}
     {(item.spec||item.benefitTag)&&<div className="flex items-center" style={{gap:vars.space['6']}}>{item.spec&&<span className="type-standard-11 text-tertiary">{item.spec}</span>}{item.benefitTag&&<Tag size="14" tone={redTone} className="h-14">{item.benefitTag}</Tag>}</div>}
     {rich&&item.priceChangeText&&<span data-part="price-change" className="type-standard-11 text-price">{item.priceChangeText}</span>}
    </OptionalPressable>
    {item.showPrice!==false&&<div className="relative z-sticky flex flex-wrap items-center justify-between" style={{gap:vars.space['6']}}>
     <Price size="cart" tone={!available?'unavailable':item.mutedPrice?'secondary':'default'} value={tidy(item.price)} unit={item.unit} estimate={item.estimatedPrice?(item.estimateLabel??'预估到手价'):undefined} estimatedValue={separateEstimate?undefined:item.estimatedPrice} originalPrice={item.originPrice&&tidy(item.originPrice)}/>
     {!available&&quantityMode!=='fixed'&&unavailableAction==='similar'?<OptionalPressable onPress={onSimilarPress} className="relative hit-area-min-y inline-flex items-center rounded-full type-standard-11 text-primary bg-transparent text-left" style={{border:`${vars.size['0-5']} solid ${vars.color.border.button}`,paddingLeft:vars.space['9'],paddingRight:vars.space['6'],paddingTop:vars.space['6'],paddingBottom:vars.space['6']}}>找相似<Icon name="Right 2" size={12}/></OptionalPressable>:attached||quantityMode==='fixed'?<span className="type-standard-12 text-tertiary">x{quantity}</span>:<Stepper variant="default" size="compact" max={999} min={1} {...(onQuantityChange?{value:quantity}:{defaultValue:quantity})} onChange={onQuantityChange&&(({value})=>onQuantityChange({value}))} itemLabel={item.title}/>}
    </div>}
    {summaryInContent&&summary}
    {!rich&&item.priceChangeText&&<span data-part="price-change" className="type-standard-11 text-price">{item.priceChangeText}</span>}
    {item.clearance&&<><span className="rounded-6 type-standard-11 text-secondary" style={{background:vars.color.bg.page,padding:vars.space['3']}}>{item.clearance.rule}</span><div className="relative flex items-center self-start w-full" style={{minHeight:vars.size['20']}}>{item.clearance.background&&<img alt="" src={item.clearance.background} className="absolute inset-0 w-full h-full"/>}<span className="relative type-standard-11 text-price" style={{paddingLeft:vars.space['6'],paddingRight:vars.space['6']}}>清仓　{item.clearance.stock}</span></div><span className="type-standard-11 text-price">{item.clearance.recovered}</span></>}
    {item.subscription&&<div className="rounded-9 flex items-center justify-between" style={{padding:vars.space['6'],background:vars.cartProductCard.subscriptionBg,color:vars.cartProductCard.subscriptionText}}><div><div className="flex items-center" style={{gap:vars.space['3']}}><span className="type-price-16" style={{color:vars.cartProductCard.subscriptionPrice}}>¥{item.subscription.price}</span><Tag size="14" pill tone={{bg:'cart-product-card.subscription-tag',text:'color.text.inverse'}}>随心订</Tag></div><span className="type-standard-11">{item.subscription.description}</span></div><Icon name="Right 2" size={12}/></div>}
   </div>
  </div>
  {separateEstimate&&<div className="flex items-center text-price" style={{marginLeft:`calc(${vars.size['24']} + ${vars.space['6']} + ${vars.cartItemGroup.imageSize} + ${vars.space['9']})`}}><Price size="cart" value={item.estimatedPrice!}/><span style={{font:vars.price.estimateLabelCartText}}>{item.estimateLabel??'预估到手价'}</span></div>}
  {!summaryInContent&&summary}

 </div>
}
