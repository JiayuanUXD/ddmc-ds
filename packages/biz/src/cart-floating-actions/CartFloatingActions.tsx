import {useEffect,useRef,useState} from 'react'
import {vars} from '@ddmc-ds/tokens'
import {FloatingAction} from '@ddmc-ds/ui'
import {componentMarkers} from '@ddmc-ds/ui/contracts'
import {cartFloatingActionsMeta} from './cart-floating-actions.meta.js'
export interface CartFloatingActionsProps {feedbackVisible?:boolean;backTopVisible?:boolean;onFeedbackPress?:()=>void;onFeedbackClose?:()=>void}
/** 固定在结算栏上方，滚动的始终是同设备的购物车内容，而非文档站外层。 */
export function CartFloatingActions({feedbackVisible=true,backTopVisible,onFeedbackPress,onFeedbackClose}:CartFloatingActionsProps){
 const root=useRef<HTMLDivElement>(null);const scroller=useRef<HTMLElement|null>(null);const [feedbackClosed,setFeedbackClosed]=useState(false);const [scrolled,setScrolled]=useState(false);const [hasScrollTarget,setHasScrollTarget]=useState(false)
 useEffect(()=>{const target=root.current?.closest('[data-ddmc-template]')?.querySelector<HTMLElement>('[data-part="primary-scroll-content"]');if(!target)return;scroller.current=target;setHasScrollTarget(true);const update=()=>setScrolled(target.scrollTop>=target.clientHeight&&target.scrollTop>0);target.addEventListener('scroll',update,{passive:true});update();return()=>{target.removeEventListener('scroll',update);scroller.current=null}},[])
 const showBackTop=backTopVisible??scrolled
 const goTop=()=>{const target=scroller.current;if(!target)return;target.scrollTo({top:0,behavior:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 // 源动效反馈循环隐藏、回顶没有目标帧：按稳定静态布局还原，回顶仅由实际滚动状态控制。
 return <div {...componentMarkers(cartFloatingActionsMeta)} ref={root} data-part="cart-floating-actions" className="flex flex-col items-start" style={{gap:vars.space['9'],width:vars.size['44']}}>
  {feedbackVisible&&!feedbackClosed&&<FloatingAction showClose onPress={onFeedbackPress} onClose={()=>{setFeedbackClosed(true);onFeedbackClose?.()}}/>}
  {showBackTop&&<FloatingAction variant="back-top" onPress={hasScrollTarget?goTop:undefined}/>}
 </div>
}
