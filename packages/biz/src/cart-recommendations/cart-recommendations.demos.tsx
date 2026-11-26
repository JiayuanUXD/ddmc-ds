import {useState} from 'react'
import type {Demo} from '@ddmc-ds/ui'
import {vars} from '@ddmc-ds/tokens'
import {CartRecommendations} from './CartRecommendations.js'
import {cartRecommendationsContract} from './cart-recommendations.contract.js'
import image from './assets/product.png'
import cold from './assets/ice.svg'
import calories from './assets/calories.svg'
function Example(_props:{onItemPress?:(payload:{index:number})=>void;onCartPress?:(payload:{index:number})=>void}){const [selected,setSelected]=useState<number|null>(null);const [added,setAdded]=useState<number[]>([]);const data=cartRecommendationsContract.props.parse(cartRecommendationsContract.variants![0].props);return <div style={{width:`calc(${vars.layout.screen.width} - ${vars.space['9']} - ${vars.space['9']})`}}><CartRecommendations items={data.items.map((item,index)=>({...item,image,imageBadges:{topImage:cold,topText:undefined,bottomImage:calories,bottomValue:'192',bottomUnit:'千卡'},badge:added.includes(index)?{count:1}:undefined}))} onItemPress={({index})=>setSelected(index)} onCartPress={({index})=>setAdded([...added,index])}/>{selected!==null&&<span role="status" className="type-standard-11 text-secondary">已选择第{selected+1}个推荐商品，详情由业务提供</span>}</div>}
export const demos:Demo[]=[{name:'default',label:'双列推荐',render:()=> <Example onItemPress={()=>{}} onCartPress={()=>{}}/>}]
