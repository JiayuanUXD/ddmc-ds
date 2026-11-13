import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {CartGiftCard} from '../src/cart-gift-card/CartGiftCard.js'
import {CartGiftBar} from '../src/cart-gift-bar/CartGiftBar.js'
import {CartProductCard} from '../src/cart-product-card/CartProductCard.js'
const gift={title:'赠品',image:'gift.png',variant:'activity' as const}
const item={title:'套餐',image:'item.png',price:'99.8',quantity:1,checked:true}
describe('新版购物车组件的独立业务状态',()=>{
 it('自动获赠可以只读，但不能把有效商品画成失效',()=>{const html=renderToStaticMarkup(<CartGiftCard {...gift} selectable={false} checked onCheckChange={()=>{}}/>);expect(html).not.toContain('<button');expect(html).not.toContain('未达门槛');expect(html).not.toContain('已赠完');expect(html).toContain('aria-disabled="true"')})
 it('盲盒未达门槛保留准确门槛和过期信息，禁止选择',()=>{const html=renderToStaticMarkup(<CartGiftCard {...gift} kind="blind-box" eligible={false} checked expiryText="今日20:29过期" qualificationText="满39元可获得，还差10元" onCheckChange={()=>{}}/>);expect(html).toContain('满39元可获得，还差10元');expect(html).toContain('今日20:29过期');expect(html).not.toContain('<button');expect(html).not.toContain('aria-checked="true"')})
 it('配送两行次序固定，第二行时段不会替换跨仓份数',()=>{const html=renderToStaticMarkup(<CartProductCard {...item} delivery={{type:'cross-warehouse-instant',crossWarehouseQuantity:2}} deliveryPromise={{type:'today-only',selectedText:'仅今日可配送·最快23:00-24:00送达'}}/>);expect(html.indexOf('含2份跨仓配送')).toBeLessThan(html.indexOf('仅今日可配送·最快23:00-24:00送达'));expect(html.match(/data-part="delivery-label"/g)).toHaveLength(2)})
 it('部分失效套餐隐藏报价与数量，保留重新选择入口',()=>{const html=renderToStaticMarkup(<CartProductCard {...item} available={false} showPrice={false} bundleSummary={{images:[],label:'含6件商品',status:'partial-invalid',placement:'content'}}/>);expect(html).not.toContain('99.8');expect(html).not.toContain('找相似');expect(html).toContain('部分商品失效');expect(html).toContain('重选')})
 it('葱蒜条不自带购买动作，未提供回调时只展示业务报价',()=>{const html=renderToStaticMarkup(<CartGiftBar mode="paid" stacked message="已赠完" options={[{key:'garlic',label:'添个蒜',price:'3999.99'}]}/>);expect(html).not.toContain('<button');expect(html).toContain('3999.99');expect(html).toContain('添个蒜')})
})
