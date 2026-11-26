import { describe, it, expect } from 'vitest'
import { exchangeProgress } from '../src/cart-exchange/progress.js'
import type { CartSessionLine } from '../src/cart-session.js'
const item=(id:string,price:string,extra:Partial<CartSessionLine>={}):CartSessionLine=>({id,title:id,image:'/product.png',price,quantity:1,checked:true,...extra})
describe('39元换购门槛',()=>{
 it('以整数分计算差额，恰好39元达标',()=>{
  const lines={main:item('main','38.76'),extra:item('extra','0.24')}
  expect(exchangeProgress(lines,{},['main'],39)).toMatchObject({eligible:false,remaining:'0.24'})
  expect(exchangeProgress(lines,{},['main','extra'],39)).toMatchObject({eligible:true,remaining:'0'})
 })
 it('随数量变化，取消选择后恢复差额',()=>{
  const lines={main:item('main','8.9')}
  expect(exchangeProgress(lines,{main:4},['main'],39)).toMatchObject({eligible:false,remaining:'3.4'})
  expect(exchangeProgress(lines,{main:5},['main'],39).eligible).toBe(true)
  expect(exchangeProgress(lines,{main:5},[],39)).toMatchObject({eligible:false,remaining:'39'})
 })
 it('不把换购、附属换购、赠品、失效和未达资格行计入自身门槛',()=>{
  const lines={main:item('main','20'),exchange:item('exchange','100',{exchangeGroup:'floor'}),attached:item('attached','100',{variant:'attached'}),gift:item('gift','100',{gift:true}),invalid:item('invalid','100',{available:false}),ineligible:item('ineligible','100',{eligible:false})}
  expect(exchangeProgress(lines,{},Object.keys(lines),39)).toMatchObject({eligible:false,remaining:'19',qualifyingCents:2000})
 })
})
