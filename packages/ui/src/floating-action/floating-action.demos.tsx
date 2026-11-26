import {useState} from 'react'
import type {Demo} from '../contract/index.js'
import {FloatingAction} from './FloatingAction.js'
function Closable({onClose}:{onClose?:()=>void}){const [visible,setVisible]=useState(true);return visible?<FloatingAction showClose onClose={()=>{onClose?.();setVisible(false)}}/>:<span role="status" className="type-standard-12 text-secondary">反馈入口已关闭</span>}
function FeedbackExample({onPress}:{onPress?:()=>void}){const [pressed,setPressed]=useState(false);return <div><FloatingAction onPress={()=>{onPress?.();setPressed(true)}}/>{pressed&&<span role="status" className="type-standard-12 text-secondary">反馈入口已触发</span>}</div>}
export const demos:Demo[]=[{name:'feedback',label:'用户反馈',render:()=> <FeedbackExample onPress={()=>{}}/>},{name:'feedback-close',label:'可关闭的用户反馈',render:()=> <Closable onClose={()=>{}}/>},{name:'back-top',label:'回顶',render:()=> <FloatingAction variant="back-top"/>}]
