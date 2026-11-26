import {z} from 'zod'
import {defineContract} from '../contract/index.js'
import {emptyStateMeta} from './empty-state.meta.js'
export const emptyStateContract=defineContract({...emptyStateMeta,label:'空状态',layer:'ui',status:'draft',summary:'复用基础布局与操作构成的空状态',source:'packages/ui/src/empty-state',props:z.object({image:z.string().meta({label:'插画图片'}),message:z.string().meta({label:'空态说明'}),actionLabel:z.string().optional().meta({label:'操作文案'})}),callbacks:[{name:'onPress',label:'点击操作'}],variants:[{name:'default',label:'默认',props:{"image": "cart-empty.png", "message": "购物车还是空的，快去加购吧", "actionLabel": "去逛逛"}}]})
