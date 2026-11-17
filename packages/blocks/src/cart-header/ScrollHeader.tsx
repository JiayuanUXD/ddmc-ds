import {useEffect,useRef,useState,type ReactNode} from 'react'
import {vars} from '@ddmc-ds/tokens'

/** 保留展开头部的流内高度；只把末尾单行吸附，避免切换高度导致商品跳动。 */
export function ScrollHeader({enabled,compactNavigation,children}:{enabled:boolean;compactNavigation:ReactNode;children:ReactNode}){
 const root=useRef<HTMLDivElement>(null)
 const compact=useRef<HTMLDivElement>(null)
 const [collapsed,setCollapsed]=useState(false)
 useEffect(()=>{
  const element=root.current
  if(!enabled||!element)return
  const host=element.closest<HTMLElement>('[data-ddmc-block]')
  let scroller=host?.parentElement
  while(scroller&&!/(auto|scroll)/.test(getComputedStyle(scroller).overflowY))scroller=scroller.parentElement
  if(!host||!scroller)return
  const statusBar=element.closest('[data-ddmc-template]')?.querySelector<HTMLElement>('[data-part="primary-status-bar"]')
  const oldBackground=statusBar?.style.backgroundColor??''
  const scrollElement=scroller
  const oldPosition=host.style.position,oldTop=host.style.top
  const hadLayer=host.classList.contains('z-sticky')
  host.style.position='sticky';host.classList.add('z-sticky')
  let threshold=0
  const update=()=>{
   const next=scrollElement.scrollTop>=threshold&&threshold>0
   setCollapsed(next)
   if(statusBar)statusBar.style.backgroundColor=next?vars.color.bg.card:oldBackground
  }
  const measure=()=>{
   // 动态布局测量，不是写死的设计尺寸；单行高度由既有变量与实际导航内容决定。
   threshold=Math.max(0,element.getBoundingClientRect().height-(compact.current?.getBoundingClientRect().height??0))
   host.style.top=`${-threshold}px`
   update()
  }
  const observer=new ResizeObserver(measure)
  observer.observe(element)
  if(compact.current)observer.observe(compact.current)
  scrollElement.addEventListener('scroll',update,{passive:true})
  measure()
  return()=>{if(statusBar)statusBar.style.backgroundColor=oldBackground;observer.disconnect();scrollElement.removeEventListener('scroll',update);host.style.position=oldPosition;host.style.top=oldTop;if(!hadLayer)host.classList.remove('z-sticky')}
 },[enabled])
 if(!enabled)return <>{children}</>
 return <div ref={root} className="relative" data-part="cart-scroll-header" data-collapsed={collapsed}>
  <div aria-hidden={collapsed} inert={collapsed}>{children}</div>
  <div ref={compact} data-part="cart-sticky-navigation" aria-hidden={!collapsed} inert={!collapsed} className="absolute inset-x-0 bottom-0 bg-card flex flex-col justify-start" style={{paddingLeft:vars.space['9'],paddingRight:vars.space['9'],paddingTop:0,paddingBottom:vars.space['9'],visibility:collapsed?'visible':'hidden',pointerEvents:collapsed?'auto':'none'}}>{compactNavigation}</div>
 </div>
}
