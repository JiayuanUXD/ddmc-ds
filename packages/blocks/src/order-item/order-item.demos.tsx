import React from 'react'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import type { Demo } from '@ddmc-ds/ui'
import { orderItemBlock } from './index.js'

// 接手 T11：示例与契约变体一一同名、props 相同（文案出自订单详情帧「商品信息」25708:176021 与商品卡片母版 10204:25180）
const baseCtx = (id: string) => demoBlockContext(`order-item-demo-${id}`)

export const demos: Demo[] = [
  {
    name: 'default',
    label: '订单详情帧（25708:176021）',
    render: () =>
      orderItemBlock.render(
        {
          items: [
            {
              id: 'oi1',
              title: '恒都原切谷饲牛肉块 300g',
              image: placeholderImage('牛肉块', 300, 300),
              unitPrice: '单价: ¥17.90/份',
              paidPrice: '实付￥17.90/份',
              quantityText: '数量: 1条',
              showAddToCart: true,
            },
            {
              id: 'oi2',
              title: '元气森林气泡水乳酸菌味 1瓶',
              image: placeholderImage('气泡水', 300, 300),
              options: ['处理方式: 清洗干净'],
              unitPrice: '单价: ¥17.90/份',
              paidPrice: '实付￥17.90/份',
              quantityText: '数量: 1条',
              tip: '夏天的榴莲放多久才可以拿出来?',
              showAddToCart: true,
            },
            {
              id: 'oi3',
              title: '海鲜捞汁（升级版本）500ml',
              image: placeholderImage('海鲜捞汁', 300, 300),
              unitPrice: '单价: ¥17.90/份',
              paidPrice: '实付￥17.90/份',
              quantityText: '数量: 1条',
              tags: [
                { text: '含2件清仓品', tone: 'discount' },
                { text: '安全溯源', tone: 'marketing' },
                { text: '不支持开发票', tone: 'neutral' },
              ],
              hints: [{ tag: '称重退差价', text: '因重量误差300g，已退款￥1.99' }],
              showAddToCart: true,
            },
          ],
          moreText: '还有1种商品',
          feeRows: [
            { label: '商品金额', value: '¥88.88' },
            { label: '配送费', value: '¥5.00' },
            { label: '包装费', value: '¥5.00' },
            { label: '优惠券', value: '-¥50.00' },
            { label: '实付金额', value: '¥18.30', highlight: true },
          ],
        },
        baseCtx('default'),
      ),
  },
  {
    name: 'with-refund',
    label: '带「申请退款」（组件母版 10204:25180）',
    render: () =>
      orderItemBlock.render(
        {
          items: [
            {
              id: 'oi1',
              title: '恒都原切谷饲牛肉块 300g',
              image: placeholderImage('牛肉块', 300, 300),
              unitPrice: '单价: ¥17.90/份',
              paidPrice: '实付￥17.90/份',
              quantityText: '数量: 1条',
              showRefund: true,
              showAddToCart: true,
            },
          ],
        },
        baseCtx('with-refund'),
      ),
  },
  {
    // 空态：没有商品（`items` 允许为空数组）
    name: 'empty',
    label: '空商品列表（空态）',
    render: () => orderItemBlock.render({ items: [] }, baseCtx('empty')),
  },
  {
    // 边界：只有一个商品（真实数据 `order-detail.items` 的第一项）
    name: 'single-item',
    label: '单个商品',
    render: () =>
      orderItemBlock.render(
        {
          items: [
            {
              id: 'od1',
              title: '元气森林气泡水乳酸菌味 480ml',
              image: placeholderImage('气泡水', 300, 300),
              unitPrice: '单价: ¥5.90/瓶',
              paidPrice: '实付￥5.90/瓶',
              quantityText: '数量: 1瓶',
              showAddToCart: true,
            },
          ],
        },
        baseCtx('single-item'),
      ),
  },
  {
    // 多状态：只有赠品（真实数据 `order-detail.items` 里 paidPrice 为「赠品」的那一项）
    name: 'gift-only',
    label: '仅赠品',
    render: () =>
      orderItemBlock.render(
        {
          items: [
            {
              id: 'od4',
              title: '海鲜捞汁（升级版本）500ml',
              image: placeholderImage('海鲜捞汁', 300, 300),
              unitPrice: '单价: ¥19.90/瓶',
              paidPrice: '赠品',
              quantityText: '数量: 1瓶',
              showAddToCart: true,
            },
          ],
        },
        baseCtx('gift-only'),
      ),
  },
]

export default demos
