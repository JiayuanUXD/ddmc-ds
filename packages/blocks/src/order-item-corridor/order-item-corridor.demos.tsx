import React from 'react'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import type { Demo } from '@ddmc-ds/ui'
import { orderItemCorridorBlock } from './index.js'

// 接手 T11：示例与契约变体一一同名、props 相同（default＝提单页帧实例 25720:188929，with-tags＝组件母版 4470:134365 里可见的标签与说明行）
const baseCtx = (id: string) => demoBlockContext(`order-item-corridor-demo-${id}`)

export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（25720:188929）',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          deliveryText: '尽快送达（预计18:30）',
          totalText: '共10件',
          items: [
            { id: 'c1', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'c2', title: '海鲜捞汁', image: placeholderImage('海鲜捞汁', 162, 162) },
            { id: 'c3', title: '崇明小葱', image: placeholderImage('小葱', 162, 162) },
            { id: 'c4', title: '生态草莓', image: placeholderImage('草莓', 162, 162) },
            { id: 'c5', title: '鲜牛奶', image: placeholderImage('牛奶', 162, 162) },
            { id: 'c6', title: '赣南脐橙', image: placeholderImage('脐橙', 162, 162) },
            { id: 'c7', title: '智利车厘子', image: placeholderImage('车厘子', 162, 162) },
            { id: 'c8', title: '冰鲜三文鱼', image: placeholderImage('三文鱼', 162, 162), temperatureTag: '冰鲜' },
          ],
        },
        baseCtx('default'),
      ),
  },
  {
    name: 'with-tags',
    label: '带「即时配送」标签、温层标签与说明行（组件母版 4470:134365）',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          titleTag: '即时配送',
          deliveryText: '尽快送达（预计18:30）',
          totalText: '共3件',
          note: '含不支持开发票商品',
          items: [
            { id: 'c1', title: '冰鲜三文鱼', image: placeholderImage('三文鱼', 162, 162), temperatureTag: '冰鲜' },
            { id: 'c2', title: '海鲜捞汁', image: placeholderImage('海鲜捞汁', 162, 162) },
            { id: 'c3', title: '崇明小葱', image: placeholderImage('小葱', 162, 162) },
          ],
        },
        baseCtx('with-tags'),
      ),
  },
]

export default demos
