import {useState,cloneElement,type ReactElement} from 'react'
import image from './assets/cart-empty.png'
import type {Demo} from '../contract/index.js'
import {EmptyState} from './EmptyState.js'
function InteractiveExample({children}:{children:ReactElement}){const [pressed,setPressed]=useState(false);return <div>{cloneElement(children as ReactElement<{onPress?:()=>void}>,{onPress:()=>setPressed(true)})}{pressed&&<p role="status">已选择操作入口，后续内容由页面提供</p>}</div>}
export const demos:Demo[]=[{name:'default',label:'默认',render:()=> <InteractiveExample><EmptyState image={image} message="购物车还是空的，快去加购吧" actionLabel="去逛逛" onPress={()=>{}}/></InteractiveExample>}]
