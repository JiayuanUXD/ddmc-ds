import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { demoBlockContext } from '../define.js'
import { cartFrequentPurchaseBlock } from './index.js'
function Example({index}:{index:number}) {
 const variant = cartFrequentPurchaseBlock.variants![index]!
 return <div style={{ width: vars.layout.screen.width }}>{cartFrequentPurchaseBlock.render(cartFrequentPurchaseBlock.props.parse(variant.props), demoBlockContext('frequent-demo'))}</div>
}
export const demos: Demo[] = [
 {name:'list',label:'我常买·样式1',render:()=> <Example index={0}/>},
 {name:'grouped',label:'我常买·样式2',render:()=> <Example index={1}/>},
 {
  // 空态：没有常买商品（`products` 允许为空数组）
  name:'empty',
  label:'空常买列表（空态）',
  render:()=> <div style={{ width: vars.layout.screen.width }}>{cartFrequentPurchaseBlock.render(cartFrequentPurchaseBlock.props.parse({ variant: 'list', products: [] }), demoBlockContext('frequent-demo-empty'))}</div>,
 },
 {
  // 多状态：展开「其他常买」（真实页面 `cart` 的常买商品前两项）
  name:'expanded',
  label:'展开其他常买',
  render:()=> (
   <div style={{ width: vars.layout.screen.width }}>
    {cartFrequentPurchaseBlock.render(
     cartFrequentPurchaseBlock.props.parse({
      variant: 'list',
      expanded: true,
      products: [
       { id: 'frequent-0', image: placeholderImage('常买商品', 120, 120), title: '元气森林气泡水乳酸菌味 1瓶', price: '38.76', unit: '/份', purchaseCount: 7, discountRate: 0.8, mktTags: [{ type: 'pink', text: '近半年买过7次' }, { type: 'save', text: '省1.8元' }] },
       { id: 'frequent-1', image: placeholderImage('常买商品', 120, 120), title: '元气森林气泡水乳酸菌味 1瓶', price: '38.76', unit: '/份', purchaseCount: 8, discountRate: 0.75, mktTags: [{ type: 'pink', text: '近半年买过7次' }, { type: 'save', text: '省1.8元' }] },
      ],
     }),
     demoBlockContext('frequent-demo-expanded'),
    )}
   </div>
  ),
 },
]
