import {vars} from '@ddmc-ds/tokens'
import {Icon} from '../icon/Icon.js'
import {OptionalPressable} from '../pressable/Pressable.js'
import {componentMarkers} from '../contract/index.js'
import {guideBubbleMeta} from './guide-bubble.meta.js'
import arrow from './assets/arrow.svg'
export interface GuideBubbleProps {text:string;onPress?:()=>void}
export function GuideBubble({text,onPress}:GuideBubbleProps){return <div {...componentMarkers(guideBubbleMeta)} className="inline-flex flex-col items-center"><img src={arrow} alt="" className="block"/><OptionalPressable onPress={onPress} className="relative hit-area-min-y inline-flex items-center text-center rounded-full text-inverse type-standard-11" style={{gap:vars.space['3'],paddingLeft:vars.space['6'],paddingRight:vars.space['6'],paddingTop:vars.space['3'],paddingBottom:vars.space['3'],background:vars.guideBubble.background}}>{text}<Icon name="Right 2" size={12}/></OptionalPressable></div>}
