import {z} from 'zod'
import {defineContract} from '../contract/index.js'
import {floatingActionMeta} from './floating-action.meta.js'
export const floatingActionContract=defineContract({...floatingActionMeta,label:'悬浮操作',layer:'ui',status:'draft',summary:'反馈和回顶悬浮按钮，位置与滚动由调用方控制',source:'packages/ui/src/floating-action',props:z.object({variant:z.enum(['feedback','back-top']).optional().meta({label:'操作类型'}),showClose:z.boolean().optional().meta({label:'显示关闭入口'})}),callbacks:[{name:'onPress',label:'点击悬浮操作'},{name:'onClose',label:'关闭反馈入口'}],variants:[
  {
    "name": "feedback",
    "label": "用户反馈",
    "props": {
      "variant": "feedback"
    }
  },
  {
    "name": "feedback-close",
    "label": "可关闭的用户反馈",
    "props": {
      "variant": "feedback",
      "showClose": true
    }
  },
  {
    "name": "back-top",
    "label": "回顶",
    "props": {
      "variant": "back-top"
    }
  }
]})
