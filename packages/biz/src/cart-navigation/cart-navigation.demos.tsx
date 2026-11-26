import { useState, cloneElement, type ReactElement } from 'react'
import type {Demo} from '@ddmc-ds/ui'
import {vars} from '@ddmc-ds/tokens'
import {CartNavigation} from './CartNavigation.js'
function NavigationDemo({children}:{children:ReactElement}) {
 const [action,setAction]=useState('')
 const [activeTab,setActiveTab]=useState<'cart'|'frequent'>('cart')
 const [managing,setManaging]=useState(false)
 return <div>{cloneElement(children as ReactElement<Record<string, unknown>>,{
  managing,activeTab,
  onCartPress:()=>{setActiveTab('cart');setAction('购物车页签已选择')},
  onAddressPress:()=>setAction('地址入口：这里由页面接入地址选择。'),
  onFrequentPress:()=>{setActiveTab('frequent');setAction('我常买页签已选择，列表由页面提供。')},
  onCouponPress:()=>setAction('优惠券入口：这里由页面接入优惠券面板。'),
  onManagePress:()=>{setManaging(v=>!v);setAction('管理入口状态已切换；商品管理内容由页面提供。')}
 })}{action && <p className="type-standard-12 text-secondary">{action}</p>}</div>
}
function ManagementMenuDemo(_props:{onMenuClose?:()=>void;onMenuSelect?:(payload:{key:string})=>void}){const [visible,setVisible]=useState(true);const [action,setAction]=useState('');return <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation address="鑫智汇科技产业园2号楼6楼" menuVisible={visible} onManagePress={()=>setVisible(!visible)} onMenuClose={()=>setVisible(false)} onMenuSelect={({key})=>{setAction(key==='share'?'分享入口已选择':'删除入口已选择');setVisible(false)}}/>{action&&<span role="status" className="type-standard-12 text-secondary">{action}</span>}</div>}
export const demos:Demo[]=[{name:"default",label:"默认导航",render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><NavigationDemo><CartNavigation {...{"address": "鑫智汇科技产业园2号楼6楼", "promotion": "2件8折", "couponCount": 3}} onCartPress={()=>{}} onAddressPress={()=>{}} onFrequentPress={()=>{}} onCouponPress={()=>{}} onManagePress={()=>{}}/></NavigationDemo></div>},{name:"compact",label:"上滑紧凑态",render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation {...{"address": "鑫智汇科技产业园2号楼6楼", "promotion": "2件8折", "couponCount": 3, "compact": true}}/></div>},{name:"no-promotion",label:"无促销角标",render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation {...{"address": "鑫智汇科技产业园2号楼6楼", "couponCount": 0}}/></div>},{name:"managing",label:"管理入口已切换",render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation {...{"address": "鑫智汇科技产业园2号楼6楼", "couponCount": 3, "managing": true}}/></div>},{name:"long-address",label:"长地址",render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation {...{"address": "上海市浦东新区鑫智汇科技产业园2号楼6楼东侧办公区", "promotion": "2件8折", "couponCount": 12}}/></div>},{name:'frequent',label:'我常买·默认',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation address="鑫智汇科技产业园2号楼6楼" activeTab="frequent"/></div>},{name:'frequent-compact',label:'我常买·上滑吸顶',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation address="鑫智汇科技产业园2号楼6楼" activeTab="frequent" compact/></div>},{name:'management-menu',label:'管理菜单·分享和删除',render:()=> <ManagementMenuDemo onMenuClose={()=>{}} onMenuSelect={()=>{}}/>},{name:'guide',label:'省钱包引导气泡',render:()=> <div style={{width:vars.layout.screen.width,padding:vars.space['9']}}><CartNavigation address="鑫智汇科技产业园2号楼6楼" guideText="省钱包更优惠" onGuidePress={()=>{}}/></div>}]
