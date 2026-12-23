import crown from '../../../biz/src/product-card/assets/tag-green-card-leaf.svg'
import { Price, couponExpandArrow } from '@ddmc-ds/biz'
import eggs0 from './eggs0.png'
import eggs1 from './eggs1.png'
import eggs2 from './eggs2.png'
import hotpot0 from './hotpot0.png'
import hotpot1 from './hotpot1.png'
import hotpot2 from './hotpot2.png'
import React, { useState } from 'react'
import { Sheet } from '@ddmc-ds/ui'


import rice from './boost-rice.png'

export const boostOffers = [
  {name:'黄天鹅膨胀券',amount:'8',products:[eggs0,eggs1,eggs2]},
  {name:'海底捞品牌膨胀券',amount:'8',products:[hotpot0,hotpot1,hotpot2]},
  {name:'开小灶自热米饭品牌膨胀券',amount:'10',image:rice,products:[]},
]
export function BoostSheet({visible,close,member,enroll}:{visible:boolean;close:()=>void;member:boolean;enroll?:()=>void}){
 const [claimed,setClaimed]=useState(false)
 const [selected,setSelected]=useState('')
 const [hint,setHint]=useState('')
 function act(name?:string){
   if(!member){close();enroll?.();return}
   if(!name){setClaimed(true);setHint('已领取绿卡会员专享券');return}
   if(!claimed){setHint('请先领取上方的绿卡会员专享券');return}
   setSelected(name);setHint('已膨胀为'+name)
 }
 return <Sheet visible={visible} onClose={close} height="max85" title="专享券超值膨胀" className="gc-boost-sheet"><div className="gc-boost-list">
 <article><div><h3><img className="gc-coupon-crown" src={crown} alt=""/>绿卡会员专享券</h3><p>全场通用<br/>有效期至2023–05–22 23:59</p></div><aside><strong><span className="gc-yen">¥</span> <em>4</em></strong>满59.01元使用<button disabled={claimed} onClick={()=>act()}>{claimed?'已领取':'立即领取'}</button></aside></article>
 <section>以下品牌可任选其一进行膨胀，膨胀需要消耗1张绿卡专享券，膨胀后<b>不可撤销</b> ⓘ</section>
 {hint&&<p role="status">{hint}</p>}
 {boostOffers.map(({name,amount,image,products})=><article key={name}><div>{image===rice&&<img className="gc-rice" src={image} alt=""/>}<h3><img className="gc-coupon-crown" src={crown} alt=""/>{name}</h3><p>{image===rice?'有效期至2023–05–22 23:59':'膨胀后7天内有效'}</p>{products.length>0&&<div className="gc-product-prices">{products.map((src,i)=><div key={src}><img src={src} alt="适用商品"/>{i===1 ? <div className="gc-brand-price"><Price size="compact" tone="member" value="25.8"/></div> : <strong><span className="gc-yen">¥</span>{i===0?'51.8':'20.8'}</strong>}{name==='黄天鹅膨胀券'&&i===0&&<del><span className="gc-yen">¥</span>42.90</del>}{name==='黄天鹅膨胀券'&&i===1&&<label><span className="gc-yen">¥</span>28.80</label>}</div>)}</div>}</div><aside><strong><span className="gc-yen">¥</span> <em>{amount}</em></strong>满{image===rice?'55':'55.01'}元使用<button disabled={!!selected} onClick={()=>act(name)}>{selected===name?'已膨胀':<>立即膨胀<img className="gc-boost-arrow" src={couponExpandArrow} alt=""/></>}</button></aside></article>)}
 </div></Sheet>
}
