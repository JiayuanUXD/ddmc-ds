import React from 'react'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from "../define.js"
import type { Demo } from '@ddmc-ds/ui'
import { orderItemCorridorBlock } from './index.js'

const baseCtx = (id: string) => demoBlockContext(`order-item-corridor-demo-${id}`)

export const demos: Demo[] = [
  {
    name: 'default',
    label: '常规商品泳道',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          deliveryNotice: '尽快送达（预计 18:30）',
          items: [
            { id: 'c1', title: '崇明生态草莓', image: placeholderImage('生态草莓', 300, 300) },
            { id: 'c2', title: '日日鲜冷藏鲜牛奶', image: placeholderImage('鲜牛奶', 300, 300) },
            { id: 'c3', title: '赣南脐橙', image: placeholderImage('赣南脐橙', 300, 300), temperatureTag: '常温' },
            { id: 'c4', title: '智利车厘子', image: placeholderImage('车厘子', 300, 300), temperatureTag: '冰鲜' },
          ],
        },
        baseCtx('default'),
      ),
  },
  {
    name: 'more-items',
    label: '10 件超长泳道',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          deliveryNotice: '尽快送达（预计 18:30）',
          totalCount: 10,
          items: [
            { id: 'a', title: '草莓', image: placeholderImage('草莓', 300, 300) },
            { id: 'b', title: '牛奶', image: placeholderImage('牛奶', 300, 300) },
            { id: 'c', title: '橙', image: placeholderImage('橙', 300, 300), temperatureTag: '常温' },
            { id: 'd', title: '车厘子', image: placeholderImage('车厘子', 300, 300), temperatureTag: '冰鲜' },
            { id: 'e', title: '蓝莓', image: placeholderImage('蓝莓', 300, 300) },
            { id: 'f', title: '五花肉', image: placeholderImage('五花肉', 300, 300), temperatureTag: '冷冻' },
            { id: 'g', title: '生菜', image: placeholderImage('生菜', 300, 300) },
            { id: 'h', title: '鸡蛋', image: placeholderImage('鸡蛋', 300, 300) },
          ],
        },
        baseCtx('more-items'),
      ),
  },
]

export default demos