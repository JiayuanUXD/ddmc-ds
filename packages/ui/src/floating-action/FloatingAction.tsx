import {vars} from '@ddmc-ds/tokens'
import {OptionalPressable} from '../pressable/Pressable.js'
import {Icon} from '../icon/Icon.js'
import {componentMarkers} from '../contract/index.js'
import {floatingActionMeta} from './floating-action.meta.js'
import feedbackArtwork from './assets/feedback.svg'
import circle from './assets/circle.svg'
export interface FloatingActionProps {variant?:'feedback'|'back-top';showClose?:boolean;onPress?:()=>void;onClose?:()=>void}
/** 原色浮层视觉含背景、阴影和反馈文字，保留源SVG；通用箭头/关闭用已有Icon。 */
export function FloatingAction({variant='feedback',showClose=false,onPress,onClose}:FloatingActionProps){return <div {...componentMarkers(floatingActionMeta)} className="relative shrink-0" style={{width:vars.size['44'],height:showClose?`calc(${vars.size['44']} + ${vars.space['3']})`:vars.size['44'],paddingTop:showClose?vars.space['3']:0}}>
 <OptionalPressable aria-label={variant==='feedback'?'用户反馈':'回到顶部'} onPress={onPress} className="relative hit-area-min flex items-center justify-center bg-transparent p-0 rounded-full text-center" style={{width:vars.size['44'],height:vars.size['44']}}><img alt="" src={variant==='feedback'?feedbackArtwork:circle} className="block"/>{variant==='back-top'&&<span className="absolute inset-0 flex items-center justify-center" style={{color:vars.floatingAction.arrowColor}}><Icon name="Top" size={24}/></span>}</OptionalPressable>
 {showClose&&<OptionalPressable aria-label="关闭用户反馈入口" onPress={onClose} className="absolute top-0 z-sticky hit-area-min-y flex items-center justify-center bg-transparent p-0 text-disabled text-center" style={{color:vars.floatingAction.closeFill,right:`calc(${vars.size['0']} - ${vars.space['3']})`,width:vars.size['16'],height:vars.size['16']}}><Icon name="Close filled" size={16}/></OptionalPressable>}
 </div>}
