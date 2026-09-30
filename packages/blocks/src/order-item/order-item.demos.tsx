import React from 'react'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from "../define.js"
import type { Demo } from '@ddmc-ds/ui'
import { orderItemBlock } from './index.js'

const baseCtx = (id: string) => demoBlockContext(`order-item-demo-${id}`)

export const demos: Demo[] = [
  {
    name: 'default',
    label: '常规订单商品',
    render: () =>
      orderItemBlock.render(
        {
          items: [
            {
              id: 'oi1',
              title: '崇明生态草莓 500g 精装盒',
              spec: '500g/盒',
              image: placeholderImage('生态草莓', 300, 300),
              price: '29.90',
              originPrice: '38.00',
              showAddToCart: true,
            },
            {
              id: 'oi2',
              title: '日日鲜冷藏鲜牛奶 950ml',
              spec: '950ml/瓶',
              image: placeholderImage('鲜牛奶', 300, 300),
              price: '12.80',
              showAddToCart: true,
            },
          ],
        },
        baseCtx('default'),
      ),
  },
  {
    name: 'long-list',
    label: '六件订单',
    render: () =>
      orderItemBlock.render(
        {
          items: [
            { id: 'a', spec: '500g/盒', image: placeholderImage('草莓', 300, 300), price: '29.90', showAddToCart: true, title: '崇明生态草莓 500g 精装盒' },
            { id: 'b', spec: '950ml/瓶', image: placeholderImage('牛奶', 300, 300), price: '12.80', showAddToCart: true, title: '日日鲜冷藏鲜牛奶 950ml' },
            { id: 'c', spec: '1kg/袋', image: placeholderImage('橙', 300, 300), price: '39.90', showAddToCart: true, title: '赣南脐橙 2.5kg 礼盒装' },
            { id: 'd', spec: '1.25kg/盒', image: placeholderImage('车厘子', 300, 300), price: '69.00', showAddToCart: true, title: '智利车厘子 2J 级 1kg' },
            { id: 'e', spec: '250g/盒', image: placeholderImage('蓝莓', 300, 300), price: '19.90', showAddToCart: true, title: '云南高山蓝莓 125g 尝鲜装' },
            { id: 'f', spec: '500g/包', image: placeholderImage('五花肉', 300, 300), price: '32.90', showAddToCart: true, title: '黑猪五花肉 500g 冷鲜' },
          ],
        },
        baseCtx('long-list'),
      ),
  },
]

export default demos