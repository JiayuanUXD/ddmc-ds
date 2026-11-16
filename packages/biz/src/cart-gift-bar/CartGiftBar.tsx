import {vars} from '@ddmc-ds/tokens'
import {Button,Icon,OptionalPressable} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {cartGiftBarMeta} from './cart-gift-bar.meta.js'
export interface CartGiftBarProps {mode?:'choose'|'paid';message?:string;stacked?:boolean;options:{key:string;label:string;price?:string}[];onClose?:()=>void;onSelect?:(payload:{key:string})=>void}
/** 赠品资格和付费报价由业务提供；只发出选择意图。 */
export function CartGiftBar({mode='choose',message='选择赠品',stacked=false,options,onClose,onSelect}:CartGiftBarProps){return <div {...componentMarkers(cartGiftBarMeta)} className="flex items-center justify-between bg-card px-9 py-6" style={{gap:vars.space['9'],borderTop:`${vars.size['0-5']} solid ${vars.cartGiftBar.border}`}}>
 <div className="flex min-w-0 items-center" style={{gap:vars.space['3']}}>{mode==='paid'&&<OptionalPressable aria-label="关闭赠品购买提示" onPress={onClose} className="relative hit-area-min-s shrink-0 p-0 bg-transparent text-disabled text-left"><Icon name="Close" size={16}/></OptionalPressable>}<span className="type-standard-12 text-brand">{message}</span></div>
 <div className="flex shrink-0 items-center" style={{gap:vars.space['9']}}>{options.map(option=><span key={option.key} className="shrink-0" style={{width:stacked?`calc(${vars.size['32']} + ${vars.size['24']} + ${vars.size['24']})`:undefined}}><Button fullWidth={stacked} size="medium" variant={option.key==='none'?'secondary':'primary'} className={stacked?'h-auto! flex-col! px-6! py-4!':'px-6!'} aria-label={`${option.price?'¥'+option.price+' ':''}${option.label}`} onPress={onSelect?()=>onSelect({key:option.key}):undefined}>{stacked&&option.price?<span className="flex flex-col"><span className="type-price-12">¥{option.price}</span><span className="type-standard-12">{option.label}</span></span>:<span>{option.price&&<span className="type-price-12">¥{option.price}</span>}{option.label}</span>}</Button></span>)}</div>
 </div>}
