import {cloneElement,useState,type ReactElement} from 'react'
import {vars} from '@ddmc-ds/tokens'
import {Dialog} from '@ddmc-ds/ui'
/** 示例宿主：承接业务回调，展示下一步预览；不发送真实业务请求。 */
export function PaymentInteractionExample({children}:{children:ReactElement}){
 const [message,setMessage]=useState('')
 const [patch,setPatch]=useState<Record<string,unknown>>({})
 const child=children as ReactElement<Record<string,unknown>>
 const handlers:Record<string,unknown>={}
 for(const [name,value] of Object.entries(child.props)){
  if(typeof value!=='function'||!name.startsWith('on'))continue
  handlers[name]=(payload?:{key:string})=>{
   const result=value(payload)
   if(name==='onClose')setPatch({visible:false})
   if(name==='onSelect'&&payload)setPatch({revealedKey:payload.key,rewardText:'超值3元饮料立减券',chances:0})
   setMessage(typeof result==='string'?result:'交互预览')
  }
 }
 return <div data-theme="light" className="p-9 shrink-0" style={{width:vars.layout.screen.width,backgroundColor:vars.color.bg.card}}>{cloneElement(child,{...patch,...handlers})}{message&&<Dialog visible title={message} description="组件交互预览，业务操作由宿主应用接入。" onClose={()=>setMessage('')}/>}</div>
}
