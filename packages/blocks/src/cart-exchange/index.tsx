import {exchangeProgress} from './progress.js'
import {useEffect} from 'react'
import type {z} from 'zod'
import type {BlockContext} from '../define.js'
import type {cartExchangeProps} from './cart-exchange.contract.js'
import {useCartSession,CartSessionProduct as CartProductCard,CartSessionGift as CartGiftCard} from '../cart-session.js'
import {CartActivityHeader} from '../cart-item-group/activity.js'
import {vars} from '@ddmc-ds/tokens'
import {CartButton,SelectButtonOption,Stepper,Tag,ProductImage} from '@ddmc-ds/ui'
import {Price} from '@ddmc-ds/biz'
import {defineBlock} from '../define.js'
import {cartExchangeDef} from './cart-exchange.contract.js'

/** 换购是独立业务楼层；基础Tag、CartButton、Stepper与选择器承载已有展示/交互能力。 */
export const cartExchangeBlock=defineBlock({...cartExchangeDef,render:(props,ctx)=><ExchangeContent props={props} ctx={ctx}/>})
function ExchangeContent({props:input,ctx}:{props:z.infer<typeof cartExchangeProps>;ctx:BlockContext<NonNullable<typeof cartExchangeDef.events>>}){
 const session=useCartSession()
 const progress=session&&input.minimumAmount!==undefined?exchangeProgress(session.lines,session.quantities,session.checkedIds,input.minimumAmount):undefined
 const eligible=progress?.eligible??input.eligible
 const register=session?.register
 useEffect(()=>{if(register)for(const item of input.items)register({...item,quantity:input.quantities[item.id]??0,checked:input.checkedIds.includes(item.id),eligible,exchangeGroup:ctx.id})},[register,input.items,eligible,ctx.id])
 const props=session?{...input,eligible,description:progress?`满${input.minimumAmount}元${input.benefitText??'享换购'}${eligible?'':`，还差${progress.remaining}元`}`:input.description,actionText:progress?(eligible?'更多换购':'去凑单'):input.actionText,quantities:session.quantities,checkedIds:session.checkedIds}:input

 if(props.items.length===0)return null
 const enumeration=props.variant==='enumeration'
 const imageSize=enumeration?vars.cartExchange.enumerationImageSize:vars.cartExchange.imageSize
 const change=session?({quantities,checkedIds}:{quantities:Record<string,number>;checkedIds:string[]})=>{for(const item of props.items){if((quantities[item.id]??0)>0)session.quantity(item.id,quantities[item.id]!);session.check(item.id,checkedIds.includes(item.id))}}:ctx.handler('change'),action=ctx.handler('actionPress')
 const attachedCount=session?(props.attachedItems??[]).reduce((sum,item,index)=>sum+(session.quantities[`${ctx.id}-attached-${index}`]??item.quantity),0):0
 const count=props.items.reduce((sum,item)=>sum+(props.quantities[item.id]??0),0)+attachedCount
 const selectedCount=props.items.reduce((sum,item)=>sum+(props.eligible&&props.checkedIds.includes(item.id)?props.quantities[item.id]??0:0),0)+(session&&props.eligible?(props.attachedItems??[]).reduce((sum,item,index)=>sum+(session.checkedIds.includes(`${ctx.id}-attached-${index}`)?session.quantities[`${ctx.id}-attached-${index}`]??item.quantity:0),0):0)
 const update=(id:string,value:number)=>{
  const item=props.items.find(i=>i.id===id)
  if(!item || value<0 || value>item.maxQuantity || count-(props.quantities[id]??0)+value>props.limit)return
  const quantities={...props.quantities,[id]:value}
  const checkedIds=props.eligible?props.checkedIds.filter(key=>quantities[key]>0):[]
  if(props.eligible&&value>0&&!checkedIds.includes(id))checkedIds.push(id)
  change?.({quantities,checkedIds})
 }
 const candidates=props.items.every(item=>(props.quantities[item.id]??0)>=item.maxQuantity)?[]:props.items
 const added=props.items.filter(item=>(props.quantities[item.id]??0)>0)
 const tagTone={bg:'tag.bg-red-subtle',text:'color.price.default',border:'color.status.error-border'} as const
 return <section className="bg-card rounded-card overflow-hidden" style={{margin:vars.space['9']}} data-qualified={props.eligible} aria-label={props.activityLabel??"全场换购"}>
  {props.leadingActivities?.map((a,index)=><CartActivityHeader divider={a.divider} key={index} label={a.label??''} description={a.description} actionText={a.actionText}/>)}
  <CartActivityHeader label={props.activityLabel??"全场换购"} description={props.description+(props.eligible&&props.showSelectionProgress!==false?`，已选${selectedCount}/${props.limit}件`:'')} actionText={props.actionText} onPress={action}/>
  {candidates.length>0&&<div data-part="exchange-candidates" className="flex overflow-x-auto" style={{gap:enumeration?vars.space['9']:vars.space['3'],padding:vars.space['9']}}>
   {candidates.map(item=><div key={item.id} className="flex shrink-0 flex-col items-center justify-between" style={{width:enumeration?imageSize:vars.cartExchange.cardWidth,minHeight:enumeration?vars.cartExchange.enumerationCardHeight:vars.cartExchange.cardHeight}}>
    <div className="relative" style={{width:imageSize,minHeight:imageSize}}>
     <div className="relative overflow-hidden rounded-9" style={{width:imageSize,height:imageSize}}><img src={item.image} alt={item.title} className="block w-full h-full object-contain"/><span className="absolute inset-0" aria-hidden style={{background:vars.cartItemGroup.imageOverlay,mixBlendMode:'multiply'}}/></div>
     {item.discount&&<div className="absolute top-0 right-0"><Tag size="14" tone={tagTone} className="h-14">{item.discount}</Tag></div>}
     <div className="absolute inset-x-0 bottom-0 rounded-b-9" aria-hidden style={{height:vars.size['20'],backgroundImage:vars.cartExchange.captionGradient,backdropFilter:`blur(${vars.cartExchange.captionBlur})`}}/>
     <div className="relative type-standard-10 text-primary" style={{marginTop:`calc(${vars.size['0']} - ${vars.size['20']})`}}>{item.title}</div>
    </div>
    <div className="flex w-full items-center justify-between" style={{paddingLeft:vars.space['3'],paddingRight:vars.space['3'],marginTop:vars.space['1']}}><div className="flex flex-col"><Price size="compact" value={item.price}/>{item.originPrice&&<span className="type-standard-11 text-tertiary line-through">￥{item.originPrice}</span>}</div><CartButton size="medium" disabled={count>=props.limit||(props.quantities[item.id]??0)>=item.maxQuantity} onPress={change&&(()=>update(item.id,(props.quantities[item.id]??0)+1))} aria-label={`换购${item.title}`}/></div>
   </div>)}
  </div>}
  {added.map(item=><div key={item.id} data-part="exchange-added" className="flex items-start" style={{padding:vars.space['9'],gap:vars.space['9']}}>
   <div className="flex items-center shrink-0" style={{gap:`calc(${vars.space['24']} - ${vars.space['3']})`}}><SelectButtonOption selectionMode="multiple" state={!props.eligible?'disabled':props.checkedIds.includes(item.id)?'selected':'unselected'} aria-label={`勾选换购${item.title}`} onPress={props.eligible&&change?()=>change({quantities:props.quantities,checkedIds:props.checkedIds.includes(item.id)?props.checkedIds.filter(id=>id!==item.id):[...props.checkedIds,item.id]}):undefined}/><ProductImage src={item.image} alt={item.title} size="medium" available={props.eligible} statusText="未达门槛"/></div>
   <div className="flex flex-1 min-w-0 flex-col justify-between" style={{minHeight:vars.cartExchange.selectedImageSize}}><div className="type-standard-14 text-primary"><Tag size="14" tone={tagTone} className="h-14 align-middle">换购</Tag>{' '}{item.title}</div><div className="flex items-center justify-between" style={{gap:vars.space['6']}}><Price size="cart" value={item.price} unit="/份" originalPrice={item.originPrice}/>{item.maxQuantity>1?<Stepper size="compact" value={props.quantities[item.id]} min={1} max={Math.min(item.maxQuantity,props.limit-count+props.quantities[item.id])} onChange={change&&(({value})=>update(item.id,value))}/>:<span className="type-standard-12 text-tertiary">x{props.quantities[item.id]}</span>}</div></div>
  </div>)}
  {props.attachedItems?.map((item,index)=><CartProductCard id={`${ctx.id}-attached-${index}`} exchangeGroup={ctx.id} key={index} {...item} eligible={progress?eligible:item.eligible} variant="attached"/>)}
  {props.giftActivity&&<CartActivityHeader divider={props.giftActivity.divider} label={props.giftActivity.label??'全场满赠'} description={props.giftActivity.description} actionText={props.giftActivity.actionText}/>}
  {props.gifts?.map((gift,index)=><CartGiftCard id={`exchange-gift-${index}`} key={index} {...gift} variant="activity"/>)}
 </section>
}
