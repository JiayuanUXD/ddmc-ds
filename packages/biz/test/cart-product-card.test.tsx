import {renderToStaticMarkup} from 'react-dom/server'
import {describe,it,expect} from 'vitest'
import {CartProductCard} from '../src/cart-product-card/CartProductCard.js'
const base={title:'气泡水',image:'test.png',price:'8.9',quantity:1,checked:true}
describe('CartProductCard信息组合',()=>{
 it('配送、营销和价格变化可以同时出现',()=>{const html=renderToStaticMarkup(<CartProductCard {...base} deliveryText="仅今日可配送" marketingTags={[{text:'限1份'},{text:'买过N次',tone:'history'}]} priceChangeText="比加入时降¥2.6"/>);for(const text of ['仅今日可配送','限1份','买过N次','比加入时降¥2.6'])expect(html).toContain(text)})
 it('预估价格与当前售价同时保留',()=>{const html=renderToStaticMarkup(<CartProductCard {...base} estimatedPrice="6.6"/>);expect(html).toContain('8.9');expect(html).toContain('6.6');expect(html).toContain('预估到手价')})
 it('缺少预估值时不展示预估标签',()=>{expect(renderToStaticMarkup(<CartProductCard {...base} estimateLabel="预估到手价"/>)).not.toContain('预估到手价')})
})
