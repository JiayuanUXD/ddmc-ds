import {z} from 'zod'
import {defineContract} from '@ddmc-ds/ui/contracts'
import {cartGiftBarMeta} from './cart-gift-bar.meta.js'
export const cartGiftBarProps=z.object({mode:z.enum(['choose','paid']).optional().meta({label:'赠品选择或付费提示'}),message:z.string().optional().meta({label:'提示文案'}),stacked:z.boolean().optional().meta({label:'长价格分行显示'}),options:z.array(z.object({key:z.string().meta({label:'选项标识'}),label:z.string().meta({label:'选项文案'}),price:z.string().optional().meta({label:'业务报价'})})).meta({label:'赠品选项'})})
export const cartGiftBarContract=defineContract({...cartGiftBarMeta,label:'购物车葱蒜提示条',layer:'biz',status:'draft',summary:'免费葱蒜选择与赠完后的付费提示',source:'packages/biz/src/cart-gift-bar',props:cartGiftBarProps,callbacks:[{name:'onClose',label:'关闭提示'},{name:'onSelect',label:'选择葱蒜选项',payload:z.object({key:z.string().meta({label:'选项标识'})})}],variants:[
  {
    "name": "figma-46682",
    "label": "小葱·免费",
    "props": {
      "options": [
        {
          "key": "none",
          "label": "不需要"
        },
        {
          "key": "scallion",
          "label": "小葱"
        }
      ]
    }
  },
  {
    "name": "figma-46681",
    "label": "葱蒜·免费",
    "props": {
      "options": [
        {
          "key": "none",
          "label": "不需要"
        },
        {
          "key": "garlic",
          "label": "大蒜"
        },
        {
          "key": "scallion",
          "label": "小葱"
        }
      ]
    }
  },
  {
    "name": "figma-46680",
    "label": "蒜·付费",
    "props": {
      "mode": "paid",
      "message": "赠品大蒜已赠完，需要购买点大蒜吗？",
      "options": [
        {
          "key": "garlic",
          "label": "添个蒜",
          "price": "0.9"
        }
      ]
    }
  },
  {
    "name": "figma-46678",
    "label": "葱·付费",
    "props": {
      "mode": "paid",
      "message": "赠品小葱已赠完，需要购买点小葱吗？",
      "options": [
        {
          "key": "scallion",
          "label": "加把葱",
          "price": "0.9"
        }
      ]
    }
  },
  {
    "name": "figma-46677",
    "label": "葱蒜·付费",
    "props": {
      "mode": "paid",
      "message": "赠品小葱和大蒜已赠完",
      "options": [
        {
          "key": "scallion",
          "label": "加把葱",
          "price": "0.9"
        },
        {
          "key": "garlic",
          "label": "添个蒜",
          "price": "0.9"
        }
      ]
    }
  },
  {
    "name": "figma-46679",
    "label": "葱蒜·长价格",
    "props": {
      "mode": "paid",
      "message": "赠品小葱和大蒜已赠完",
      "stacked": true,
      "options": [
        {
          "key": "scallion",
          "label": "加把葱",
          "price": "3999.99"
        },
        {
          "key": "garlic",
          "label": "添个蒜",
          "price": "3999.99"
        }
      ]
    }
  }
]})
