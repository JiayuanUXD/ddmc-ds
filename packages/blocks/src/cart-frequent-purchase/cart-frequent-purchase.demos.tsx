import type { Demo } from '@ddmc-ds/ui'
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
]
