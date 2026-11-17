import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {cartItemGroupBlock} from '../src/cart-item-group/index.js'
import {cartSettleBarBlock} from '../src/cart-settle-bar/index.js'
const ctx={id:'activity-test',emit:()=>{},handler:()=>undefined}
describe('购物车活动展示边界',()=>{
 it('满赠与参与商品分别建模，未达状态不提供可勾选赠品',()=>{
  const variant=cartItemGroupBlock.variants!.find(v=>v.name==='gift-unqualified')!
  const html=renderToStaticMarkup(cartItemGroupBlock.render(cartItemGroupBlock.props.parse(variant.props),ctx))
  expect(html).toContain('data-gift-variant="activity"');expect(html).toContain('未达门槛');expect(html).toContain('aria-disabled="true" aria-label="选择赠品');expect(html).toContain('元气森林')
 })
 it('显式关闭结算对传入商品列表同样生效，活动展示快照不冒充可结算报价',()=>{
  const html=renderToStaticMarkup(cartSettleBarBlock.render(cartSettleBarBlock.props.parse({items:[{id:'a',price:'8.9'}],quantities:{a:2},checkedIds:['a'],disabled:true}),ctx))
  expect(html.replace(/<[^>]*>/g,'')).toContain('17.80');expect(html).toMatch(/<button[^>]* disabled=/)
 })
 it('穷举参考价不累计重复展示的示例商品',()=>{
  const html=renderToStaticMarkup(cartSettleBarBlock.render(cartSettleBarBlock.props.parse({displayMode:'reference',totalPrice:'39',selectedCount:10,disabled:true,items:[{id:'a',price:'99'}],checkedIds:['a']}),ctx))
  const text=html.replace(/<[^>]*>/g,'');expect(text).toContain('39');expect(text).not.toContain('99');expect(text).toContain('去结算(10)')
 })
 it('清除活动后仍为普通商品分组',()=>{
  const props=cartItemGroupBlock.props.parse({title:'自营生鲜',activity:null,items:[]})
  expect(renderToStaticMarkup(cartItemGroupBlock.render(props,ctx))).not.toContain('data-part="cart-activity-header"')
 })
})
