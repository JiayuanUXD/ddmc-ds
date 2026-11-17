import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {CartGiftCard} from '../src/cart-gift-card/CartGiftCard.js'
const base={title:'老婆饼',image:'cake.jpg',variant:'selection' as const,originPrice:'13.8'}
describe('赠品面板卡片',()=>{
 it('面板款不带购物车标签及数量修改入口',()=>{const html=renderToStaticMarkup(<CartGiftCard {...base}/>);expect(html).toContain('selection');expect(html).toContain('老婆饼');expect(html).toContain('13.8');expect(html).not.toContain('>赠品<');expect(html).not.toContain('Stepper');expect(html).not.toContain('<button')})
 it.each([{eligible:false},{available:false}])('资格或库存不足时不接受选择操作 %j',props=>{const html=renderToStaticMarkup(<CartGiftCard {...base} {...props} checked onCheckChange={()=>{}}/>);expect(html).not.toContain('<button');expect(html).toContain('aria-disabled="true"')})
 it('有回调且可领取时提供可操作的选择器',()=>{const html=renderToStaticMarkup(<CartGiftCard {...base} checked onCheckChange={()=>{}}/>);expect(html).toContain('<button');expect(html).toContain('aria-checked="true"')})
})
