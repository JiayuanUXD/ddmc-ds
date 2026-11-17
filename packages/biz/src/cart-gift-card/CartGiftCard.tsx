import {DeliveryInfo,type CartDelivery} from '../cart-product-card/delivery-info.js'
import {vars} from '@ddmc-ds/tokens'
import {ProductImage,Icon,OptionalPressable,SelectButtonOption,Tag} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {Price} from '../price/Price.js'
import {cartGiftCardMeta} from './cart-gift-card.meta.js'
export interface CartGiftCardProps {title:string;image:string;variant?:'compact'|'activity'|'selection';kind?:'gift'|'coupon'|'blind-box'|'free-vegetable';price?:string;deliveryText?:string;delivery?:CartDelivery;deliveryPromise?:{type:'today-only'|'next-day';selectedText?:string};expiryText?:string;qualificationText?:string;imageBadge?:string;imageBadgeLabel?:string;statusText?:string;soldOutSummary?:{images:string[];text:string};onSummaryPress?:()=>void;quantity?:number;originPrice?:string;imageFit?:'contain'|'cover';checked?:boolean;available?:boolean;eligible?:boolean;selectable?:boolean;onCheckChange?:(payload:{checked:boolean})=>void}
/** 库存、资格、勾选相互独立，由调用方提供。 */
export function CartGiftCard({title,image,checked=false,available=true,eligible=true,variant='compact',quantity=1,originPrice,imageFit='contain',kind='gift',selectable:selectionEnabled=true,price='0',deliveryText,delivery,deliveryPromise,expiryText,qualificationText,imageBadge,imageBadgeLabel,statusText,soldOutSummary,onSummaryPress,onCheckChange}:CartGiftCardProps){
 const selectable=available&&eligible&&selectionEnabled
 if(variant==='selection')return <div {...componentMarkers(cartGiftCardMeta)} data-gift-variant="selection" className="isolate flex items-start" style={{paddingTop:vars.space['9'],paddingBottom:vars.space['9'],gap:vars.space['9']}}>
  <div className="flex shrink-0 items-center" style={{gap:vars.space['6']}}><SelectButtonOption selectionMode="multiple" className="relative z-sticky" state={!selectable?'disabled':checked?'selected':'unselected'} aria-label={`选择赠品${title}`} onPress={selectable&&onCheckChange?()=>onCheckChange({checked:!checked}):undefined}/><div className="relative shrink-0 rounded-9 overflow-hidden bg-card" style={{width:vars.cartItemGroup.imageSize,height:vars.cartItemGroup.imageSize}}><img src={image} alt={title} className="w-full h-full" style={{objectFit:imageFit,opacity:available?undefined:vars.opacity.disabled}}/><span className="absolute inset-0" aria-hidden style={{backgroundColor:vars.cartItemGroup.imageOverlay,mixBlendMode:'multiply'}}/></div></div>
  <div className="flex flex-col flex-1 min-w-0 justify-between" style={{minHeight:vars.cartItemGroup.imageSize}}><div className={`type-standard-14 ${selectable?'text-primary':'text-disabled'}`}>{title}</div><div>{!selectable&&<span className="block type-standard-11 text-tertiary">{available?'未达领取条件':'已赠完'}</span>}<Price size="cart" value="0.0" unit="/份" originalPrice={originPrice}/></div></div>
 </div>
 if(variant==='activity'){
  const freeVegetable=kind==='free-vegetable'
  const minHeight=freeVegetable?vars.cartItemGroup.imageSize:vars.cartExchange.selectedImageSize
  return <div {...componentMarkers(cartGiftCardMeta)} data-gift-variant="activity" data-gift-kind={kind} className="isolate flex flex-col" style={{padding:vars.space['9'],gap:vars.space['9']}}>
   <div className="flex items-start" style={{gap:vars.space['9']}}>
    <div className="flex shrink-0 items-center" style={{gap:freeVegetable?vars.space['6']:`calc(${vars.space['24']} - ${vars.space['3']})`}}>
     <SelectButtonOption selectionMode="multiple" className="relative z-sticky" state={!selectable?'disabled':checked?'selected':'unselected'} aria-label={`选择赠品${title}`} onPress={selectable&&onCheckChange?()=>onCheckChange({checked:!checked}):undefined}/>
     <ProductImage src={image} alt={title} size={freeVegetable?'large':'medium'} fit={imageFit} available={available&&eligible} statusText={statusText??(available?'未达门槛':'已赠完')} badgeImage={imageBadge} badgeLabel={imageBadgeLabel}/>
    </div>
    <div className="flex flex-col flex-1 min-w-0 justify-between" style={{minHeight,gap:vars.space['6']}}>
     <div className="flex flex-col" style={{gap:vars.space['3']}}>
      <div className={`type-standard-14 ${available?'text-primary':'text-disabled'}`}>{!freeVegetable&&<><Tag size="14" className="h-14 align-middle" tone={{bg:'tag.bg-red-subtle',text:'color.price.default',border:'color.status.error-border'}}>赠品</Tag>{' '}</>}{title}</div>
      {qualificationText&&!eligible&&<span className="type-standard-11 text-tertiary">{qualificationText}</span>}
      {expiryText&&available&&<span className="type-standard-11 text-price">{expiryText}</span>}
      <DeliveryInfo slot="source" delivery={delivery} checked={checked}/><DeliveryInfo slot="promise" text={deliveryText} delivery={deliveryPromise} checked={checked}/>
     </div>
     <div className="flex items-center justify-between"><Price size="cart" value={price} unit={freeVegetable?undefined:'/份'} originalPrice={originPrice}/><span className="type-standard-12 text-tertiary">x{quantity}</span></div>
    </div>
   </div>
   {soldOutSummary&&<OptionalPressable onPress={onSummaryPress} className="relative flex w-full text-left items-center justify-between rounded-9 bg-page p-3 type-standard-11 text-secondary" style={{marginLeft:`calc(${vars.size['24']} + ${vars.space['6']})`}}><span className="flex">{soldOutSummary.images.map((src,index)=><img key={index} src={src} alt={`已赠完商品${index+1}`} className="w-20 h-20 rounded-3 object-contain opacity-disabled"/>)}</span><span className="inline-flex items-center">{soldOutSummary.text}<Icon name="Down 2" size={12}/></span></OptionalPressable>}
  </div>
 }

 return <div {...componentMarkers(cartGiftCardMeta)} className="isolate flex items-center rounded-card" style={{padding:vars.space['9'],gap:vars.space['9'],backgroundColor:checked&&selectable?vars.cartGiftCard.selectedBg:undefined}}>
  <div className="flex shrink-0 items-center" style={{gap:vars.space['6']}}>
   <SelectButtonOption type="green-card" selectionMode="multiple" className="relative z-sticky" state={!selectable?'disabled':checked?'selected':'unselected'} aria-label={`选择赠品${title}`} onPress={selectable&&onCheckChange?()=>onCheckChange({checked:!checked}):undefined}/>
   <div className="relative shrink-0 rounded-9 overflow-hidden bg-card" style={{width:vars.cartGiftCard.imageSize,height:vars.cartGiftCard.imageSize}}>
    <img src={image} alt={title} className="w-full h-full object-contain"/>
    {!available&&<span className="absolute inset-x-0 top-0 rounded-full type-standard-11 text-inverse text-center" style={{backgroundColor:vars.color.bg.mask}}>补货中</span>}
   </div>
  </div>
  <div className="min-w-0 flex-1 type-standard-14" style={{color:selectable?vars.color.text.primary:vars.color.text.disabled}}>
   <span className="inline-block rounded-3 type-standard-10" style={{paddingLeft:vars.space['3'],paddingRight:vars.space['3'],backgroundColor:selectable?vars.cartGiftCard.tagBg:undefined,border:`${vars.size['0-5']} solid ${selectable?vars.cartGiftCard.tagBorder:vars.color.border.default}`,color:selectable?vars.cartGiftCard.tagText:vars.color.text.disabled}}>限量赠品</span>{' '}{title}
   {available&&!eligible&&<span className="block type-standard-11 text-tertiary">未达领取条件</span>}
  </div>
 </div>
}
