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
  {
    // 空态：没有商品（`items` 允许为空数组）
    name: 'empty',
    label: '空商品甬道（空态）',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          deliveryText: '尽快送达（预计18:30）',
          totalText: '共0件',
          items: [],
        },
        baseCtx('empty'),
      ),
  },
  {
    // 边界：只有一个商品（真实数据 `checkout.items` 的第一项）
    name: 'single-item',
    label: '单个商品',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          deliveryText: '尽快送达（预计18:30）',
          totalText: '共1件',
          items: [{ id: 'ck1', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) }],
        },
        baseCtx('single-item'),
      ),
  },
  {
    // 多状态：不传 note（可选），不显示说明行（真实数据 `checkout.items` 的八项）
    name: 'no-note',
    label: '无说明行',
    render: () =>
      orderItemCorridorBlock.render(
        {
          title: '送达时间',
          deliveryText: '尽快送达（预计18:30）',
          totalText: '共10件',
          items: [
            { id: 'ck1', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck2', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck3', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck4', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck5', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck6', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck7', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
            { id: 'ck8', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162), temperatureTag: '冰鲜' },
          ],
        },
        baseCtx('no-note'),
      ),
  },
]

export default demos
