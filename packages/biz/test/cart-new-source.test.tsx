import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {CartProductCard} from '../src/cart-product-card/CartProductCard.js'
import {CartNavigation} from '../src/cart-navigation/CartNavigation.js'
import {cartProductCardProps} from '../src/cart-product-card/cart-product-card.contract.js'
import {cartProductSourceExamples} from '../src/cart-product-card/source-examples.js'
const base={title:'测试商品',image:'test.png',price:'8.9',quantity:1,checked:true}
describe('最新购物车组件状态',()=>{
 it('全部商卡快照可由公开契约读取',()=>{expect(cartProductSourceExamples).toHaveLength(13);for(const row of cartProductSourceExamples)expect(()=>cartProductCardProps.parse(row.props)).not.toThrow()})
 it('失效品即使有数量和勾选回调也不出现可操作的步进器',()=>{const html=renderToStaticMarkup(<CartProductCard {...base} available={false} onCheckChange={()=>{}} onQuantityChange={()=>{}}/>);expect(html).not.toContain('role="button"');expect(html).not.toContain('aria-label="增加');expect(html).toContain('找相似')})
 it('未达换购门槛不允许勾选且仍保留固定件数',()=>{const html=renderToStaticMarkup(<CartProductCard {...base} variant="attached" eligible={false} onCheckChange={()=>{}}/>);expect(html).toContain('aria-disabled="true"');expect(html).toContain('未达门槛');expect(html).toContain('x1')})
 it('我常买选中后隐藏购物车的优惠券和管理入口',()=>{const html=renderToStaticMarkup(<CartNavigation address="测试地址" activeTab="frequent" promotion="2件8折"/>);expect(html).toContain('我常买');expect(html).not.toContain('优惠券');expect(html).not.toContain('管理');expect(html).not.toContain('2件8折')})
})
