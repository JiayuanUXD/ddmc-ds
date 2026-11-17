import {vars} from '@ddmc-ds/tokens'
export interface CartDelivery {
 type:'cross-warehouse-instant'|'next-day'|'presale'|'cross-warehouse-half-day'|'today-only'
 selectedText?:string
 crossWarehouseQuantity?:number
}
export interface DeliveryInfoProps {text?:string;delivery?:CartDelivery;checked?:boolean;className?:string;slot?:'source'|'promise'}
/** Figma 8296:38381 / 8296:38392：只映射已勾选/未勾选展示；时段与跨仓份数由业务分配结果提供。 */
export function DeliveryInfo({text,delivery,checked=false,className,slot}:DeliveryInfoProps){
 let value=text?.trim(),color=vars.color.text.brand
 if(delivery){
  color=vars.cartProductCard.deliveryBlue
  switch(delivery.type){
   case 'cross-warehouse-instant':
    if(!checked)return null
    color=vars.color.text.brand
    value=delivery.selectedText?.trim()||(delivery.crossWarehouseQuantity?`含${delivery.crossWarehouseQuantity}份跨仓配送`:'含跨仓配送')
    break
   case 'next-day':value=checked?(delivery.selectedText?.trim()||'明日送达'):'明日送达';break
   case 'today-only':color=vars.color.text.brand;value=checked?(delivery.selectedText?.trim()||'仅今日可配送'):'仅今日可配送';break
   case 'presale':value='预售';break
   case 'cross-warehouse-half-day':value=checked?(delivery.selectedText?.trim()||'跨仓半日达'):'跨仓半日达';break
  }
 }
 if(!value)return null
 return <span data-part="delivery-label" data-delivery-slot={slot} data-delivery-type={delivery?.type} className={className} style={{display:'block',font:vars.text.standard['11'],color,overflowWrap:'anywhere'}}>{value}</span>
}
