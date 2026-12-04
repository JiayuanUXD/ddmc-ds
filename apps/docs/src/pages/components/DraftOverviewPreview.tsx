import {useEffect,useRef,useState} from 'react'
import {vars} from '@ddmc-ds/tokens'
import {loadDemos} from '../../data/component-loaders.js'
import {useInView} from '../../hooks/useInView.js'
import {usePreviewLoadSlot} from '../../hooks/usePreviewLoadSlot.js'
import {PREVIEW_HEIGHT_MESSAGE} from '../../preview/message.js'
import type {ResolvedTheme} from '../../theme/theme.js'

/** 未建立正式截图基准的草稿仍能在总览中审查；已有缩略图继续使用静态图片。 */
export function DraftOverviewPreview({name,source,theme}:{name:string;source:string;theme:ResolvedTheme}){
 const [host,inView]=useInView<HTMLDivElement>()
 const frame=useRef<HTMLIFrameElement>(null)
 const [demo,setDemo]=useState<string>()
 const [height,setHeight]=useState<number>()
 const [scale,setScale]=useState(1)
 const {granted,onLoad}=usePreviewLoadSlot(inView&&!!demo)
 useEffect(()=>{if(!inView)return;let live=true;loadDemos(source).then(demos=>{if(live)setDemo((demos.find(d=>d.name==='default')??demos[0])?.name)}).catch(()=>{});return()=>{live=false}},[inView,source])
 useEffect(()=>{const handle=(event:MessageEvent)=>{if(event.source!==frame.current?.contentWindow||event.origin!==window.location.origin)return;const data=event.data;if(data?.type===PREVIEW_HEIGHT_MESSAGE&&typeof data.height==='number'&&Number.isFinite(data.height)&&data.height>0)setHeight(data.height)};window.addEventListener('message',handle);return()=>window.removeEventListener('message',handle)},[])
 useEffect(()=>{const el=host.current;if(!el)return;const update=()=>{const iframe=frame.current;if(!iframe)return;const inset=parseFloat(getComputedStyle(el).getPropertyValue('--space-24'))||0;setScale(Math.min(1,Math.max(0,(el.clientWidth-inset-inset)/iframe.offsetWidth),height?Math.max(0,(el.clientHeight-inset-inset)/height):1))};const observer=new ResizeObserver(update);observer.observe(el);update();return()=>observer.disconnect()},[host,height,granted])
 useEffect(()=>{const doc=frame.current?.contentDocument;if(doc)doc.documentElement.dataset.theme=theme},[theme,granted])
 return <div ref={host} className="docs-overview-draft-preview" aria-hidden>{granted&&demo&&<iframe ref={frame} tabIndex={-1} title={`${name}草稿预览`} src={`/preview.html?${new URLSearchParams({kind:'component',name,demo})}`} onLoad={()=>{const doc=frame.current?.contentDocument;if(doc)doc.documentElement.dataset.theme=theme;onLoad()}} style={{width:vars.layout.screen.width,height:height?`${height}px`:vars.docs.componentPreviewMinHeight,transform:`translate(-50%, -50%) scale(${scale})`,visibility:height?'visible':'hidden'}}/>}</div>
}
