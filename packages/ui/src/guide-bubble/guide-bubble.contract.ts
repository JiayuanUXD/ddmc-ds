import {z} from 'zod'
import {defineContract} from '../contract/index.js'
import {guideBubbleMeta} from './guide-bubble.meta.js'
export const guideBubbleContract=defineContract({...guideBubbleMeta,label:'引导气泡',layer:'ui',status:'draft',summary:'复用基础布局与操作构成的引导气泡',source:'packages/ui/src/guide-bubble',props:z.object({text:z.string().meta({label:'引导文案'})}),callbacks:[{name:'onPress',label:'点击操作'}],variants:[{name:'default',label:'默认',props:{"text": "省钱包更优惠"}}]})
