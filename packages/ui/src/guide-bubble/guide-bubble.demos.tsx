import {useState,cloneElement,type ReactElement} from 'react'
import type {Demo} from '../contract/index.js'
import {GuideBubble} from './GuideBubble.js'
function InteractiveExample({children}:{children:ReactElement}){const [pressed,setPressed]=useState(false);return <div>{cloneElement(children as ReactElement<{onPress?:()=>void}>,{onPress:()=>setPressed(true)})}{pressed&&<p role="status">已选择操作入口，后续内容由页面提供</p>}</div>}
export const demos:Demo[]=[{name:'default',label:'默认',render:()=> <InteractiveExample><GuideBubble text="省钱包更优惠" onPress={()=>{}}/></InteractiveExample>}]
