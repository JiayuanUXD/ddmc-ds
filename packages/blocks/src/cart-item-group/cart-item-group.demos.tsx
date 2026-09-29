import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartItemGroupBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '常规在售列表',
    render: () => {
      const ctx = demoBlockContext('cart-item-group-demo-default')
      return cartItemGroupBlock.render(
        {
          title: '自营生鲜',
          items: [
            {
              id: 'c1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=300',
              price: '29.90',
              originPrice: '38.00',
              quantity: 2,
              checked: true,
              benefitTag: '直降¥8.1',
            },
            {
              id: 'c2',
              title: '日日鲜冷藏鲜牛奶 950ml',
              spec: '950ml/瓶',
              image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300',
              price: '12.80',
              quantity: 1,
              checked: true,
            },
          ],
        },
        ctx,
      )
    },
  },
  {
    name: 'with-expired',
    label: '包含失效商品',
    render: () => {
      const ctx = demoBlockContext('cart-item-group-demo-expired')
      return cartItemGroupBlock.render(
        {
          title: '自营生鲜',
          items: [
            {
              id: 'c1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=300',
              price: '29.90',
              quantity: 1,
              checked: false,
            },
          ],
          expiredItems: [
            {
              id: 'e1',
              title: '鲜活小龙虾 1kg 尝鲜装',
              image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300',
              price: '49.90',
              reason: '已售罄',
            },
          ],
        },
        ctx,
      )
    },
  },
]
