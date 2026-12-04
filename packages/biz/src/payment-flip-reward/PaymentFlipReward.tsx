import type {CSSProperties} from 'react'
import {vars} from '@ddmc-ds/tokens'
import {Button,OptionalPressable} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {paymentFlipRewardMeta} from './payment-flip-reward.meta.js'
import background from '../payment-result-header/assets/flip-background.png'
import back from '../payment-result-header/assets/card-back.png'
import revealed from '../payment-result-header/assets/card-revealed.png'
import hand from '../payment-result-header/assets/tap-hand.png'
import {guideLayer,guideHandLayer,guideSpotLayer,guideRingLayer} from './layers.js'
import './guide.css'
export interface PaymentFlipRewardProps {chances?:number;revealedKey?:string;rewardText?:string;rewardAmount?:string;rewardThreshold?:string;rewardActionLabel?:string;onRewardPress?:(payload:{key:string})=>void;showGuide?:boolean;onSelect?:(payload:{key:string})=>void;onRulesPress?:()=>void}
export function PaymentFlipReward({chances=1,revealedKey,rewardText='超值3元饮料立减券',rewardAmount='3',rewardThreshold='满39元可用',rewardActionLabel='去使用',onRewardPress,showGuide=true,onSelect,onRulesPress}:PaymentFlipRewardProps){
 return <section {...componentMarkers(paymentFlipRewardMeta)} className="relative" style={{borderRadius:vars.paymentFlipReward.rowRadius,backgroundImage:`url(${background})`,backgroundSize:'100% 100%',minHeight:vars.paymentFlipReward.height}}>
 <div className="relative flex items-center justify-between px-12" style={{color:vars.paymentFlipReward.title,height:vars.paymentFlipReward.headerHeight}}><div className="flex items-center gap-6"><h3 className="m-0" style={{font:vars.paymentFlipReward.titleText}}>惊喜翻翻乐</h3><span className="type-standard-12" style={{color:vars.paymentFlipReward.caption}}>{revealedKey?'恭喜您获得1次翻牌机会':chances>0?`恭喜您获得${chances}次翻牌机会`:'本次翻牌机会已用完'}</span></div><OptionalPressable onPress={onRulesPress} className="relative hit-area-min-y bg-transparent p-0 type-standard-12" style={{color:vars.paymentFlipReward.caption}}>规则</OptionalPressable></div>
 <div className="payment-flip-reward__row relative flex justify-between items-center" data-part="card-backdrop" style={{height:vars.paymentFlipReward.rowHeight,paddingInline:`calc(${vars.space['24']} - ${vars.space['1']})`,borderRadius:vars.paymentFlipReward.rowRadius,background:`color-mix(in srgb, ${vars.color.bg.card} 75%, transparent)`,backdropFilter:`blur(${vars.size['6']})`,WebkitBackdropFilter:`blur(${vars.size['6']})`,boxShadow:`inset 0 calc(0px - ${vars.space['12']}) ${vars.size['15']} color-mix(in srgb, ${vars.color.bg.card} 40%, transparent)`}}>
 {['1','2','3'].map(key=><OptionalPressable key={key} aria-label={`翻开第${key}张牌`} onPress={!revealedKey&&chances>0&&onSelect?()=>onSelect({key}):undefined} className="relative p-0 bg-transparent flex items-center justify-center" style={{width:vars.paymentFlipReward.cardWidth,height:vars.paymentFlipReward.cardHeight}}><img src={revealedKey===key?revealed:back} alt="" className="block w-full h-full object-cover"/>{revealedKey===key&&<span data-part="reward-content" className="absolute inset-3 flex flex-col items-center pt-1" style={{color:vars.color.price.default}}>
 <span className="flex items-center justify-center type-standard-10 shrink-0" data-part="reward-threshold" style={{width:`calc(${vars.paymentFlipReward.cardWidth} - ${vars.size['20']})`,height:vars.size['18'],color:vars.paymentFlipReward.rewardThreshold,background:vars.color.bg.card,borderRadius:`0 0 ${vars.radius['6']} ${vars.radius['6']}`}}>{rewardThreshold}</span>
 <span className="mt-3 flex items-baseline justify-center shrink-0" style={{height:vars.size['20']}}><span className="type-price-14">¥</span><span className="type-price-20">{rewardAmount}</span></span>
 <span className="mt-6 block w-full text-center type-header-11 line-clamp-2" style={{height:`calc(${vars.size['14']} + ${vars.size['14']})`}}>{rewardText}</span>
 <span className="absolute" style={{bottom:vars.space['6'],width:vars.paymentFlipReward.rewardButtonWidth,'--button-neutral-border':vars.color.price.default} as CSSProperties}><Button className="payment-flip-reward__reward-action" size="small" variant="neutral" textColor="color.price.default" fullWidth onPress={onRewardPress?()=>onRewardPress({key}):undefined}>{rewardActionLabel}</Button></span>
 </span>}</OptionalPressable>)}
 </div>
 {showGuide&&!revealedKey&&chances>0&&<span className="payment-flip-guide absolute pointer-events-none" aria-hidden data-part="tap-guide" style={{...guideLayer,width:`calc(${vars.size['30']} + ${vars.size['30']})`,height:`calc(${vars.size['30']} + ${vars.size['30']})`}}>{['4426:27539','4426:27540','4426:27541'].map(id=><span key={id} data-motion-node={id} className="payment-flip-guide__spot absolute" style={guideSpotLayer}/>)}{['4426:27542','4426:27543','4426:27544'].map(id=><span key={id} data-motion-node={id} className="payment-flip-guide__ring absolute" style={guideRingLayer}/>)}<img src={hand} alt="" data-motion-node="4426:27545" className="absolute" style={guideHandLayer}/></span>}
 </section>
}
