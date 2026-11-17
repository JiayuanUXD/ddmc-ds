import {CartGiftCard} from '../src/cart-gift-card/CartGiftCard.js'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {DeliveryInfo} from '../src/cart-product-card/delivery-info.js'
import type {CartDelivery} from '../src/cart-product-card/delivery-info.js'
const render=(delivery:CartDelivery,checked:boolean)=>renderToStaticMarkup(<DeliveryInfo delivery={delivery} checked={checked}/>)
describe('购物车配送标签勾选状态',()=>{
 it('跨仓即时达仅勾选后显示业务分配份数',()=>{const d:CartDelivery={type:'cross-warehouse-instant',crossWarehouseQuantity:2};expect(render(d,false)).toBe('');expect(render(d,true)).toContain('含2份跨仓配送');expect(render(d,true)).toContain('var(--color-text-brand)')})
 it.each([
  ['next-day','明日送达','最快明日06:00–06:30送达'],
  ['cross-warehouse-half-day','跨仓半日达','跨仓·最快23:00–24:00送达'],
 ] as const)('%s按勾选展示类别或业务时段',(type,label,selectedText)=>{expect(render({type,selectedText},false)).toContain(label);expect(render({type,selectedText},false)).not.toContain(selectedText);expect(render({type,selectedText},true)).toContain(selectedText);expect(render({type},true)).toContain(label);expect(render({type},true)).toContain('var(--cart-product-card-delivery-blue)')})
 it('预售不因勾选而改变文案',()=>{expect(render({type:'presale'},false)).toBe(render({type:'presale'},true));expect(render({type:'presale'},true)).toContain('预售')})
 it('结构化配置优先于旧配送文字',()=>{expect(renderToStaticMarkup(<DeliveryInfo text="旧文案" delivery={{type:'presale'}}/>)).not.toContain('旧文案')})
})

describe('新版配送标签位2',()=>{
 it('仅今日勾选后显示完整承诺，取消后恢复简称且保持品牌绿',()=>{
  const delivery:CartDelivery={type:'today-only',selectedText:'仅今日可配送·最快23:00-24:00送达'}
  expect(render(delivery,false)).toContain('仅今日可配送')
  expect(render(delivery,false)).not.toContain('23:00')
  expect(render(delivery,true)).toContain(delivery.selectedText)
  expect(render(delivery,true)).toContain('var(--color-text-brand)')
 })
 it('缺少业务时段时不编造送达时间',()=>{
  expect(render({type:'today-only'},true)).not.toContain('23:00')
  expect(render({type:'next-day'},true)).not.toContain('06:00')
 })
})

it('活动赠品复用两处配送标签并跟随赠品勾选',()=>{
 const props={variant:'activity' as const,title:'赠品',image:'/gift.png',delivery:{type:'cross-warehouse-instant' as const,crossWarehouseQuantity:2},deliveryPromise:{type:'today-only' as const,selectedText:'仅今日可配送·最快23:00-24:00送达'}}
 const checked=renderToStaticMarkup(<CartGiftCard {...props} checked/>),unchecked=renderToStaticMarkup(<CartGiftCard {...props} checked={false}/>)
 expect(checked).toContain('含2份跨仓配送')
 expect(checked).toContain('仅今日可配送·最快23:00-24:00送达')
 expect(unchecked).not.toContain('含2份跨仓配送')
 expect(unchecked).not.toContain('23:00')
 expect(unchecked).toContain('仅今日可配送')
})
