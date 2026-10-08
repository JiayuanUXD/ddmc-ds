import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartItemGroupBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '常规在售列表',
    render: () => {
      const ctx = demoBlockContext('cart-item-group-demo-default')
      return cartItemGroupBlock.render(
        cartItemGroupBlock.props.parse({
          title: '自营生鲜',
          items: [
            {
              id: 'c1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: placeholderImage('生态草莓', 300, 300),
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
              image: placeholderImage('鲜牛奶', 300, 300),
              price: '12.80',
              quantity: 1,
              checked: true,
            },
          ],
        }),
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
        cartItemGroupBlock.props.parse({
          title: '自营生鲜',
          items: [
            {
              id: 'c1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: placeholderImage('生态草莓', 300, 300),
              price: '29.90',
              quantity: 1,
              checked: false,
            },
          ],
          expiredItems: [
            {
              id: 'e1',
              title: '鲜活小龙虾 1kg 尝鲜装',
              image: placeholderImage('小龙虾', 300, 300),
              price: '49.90',
              reason: '已售罄',
            },
          ],
        }),
        ctx,
      )
    },
  },
]
