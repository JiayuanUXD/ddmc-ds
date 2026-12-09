import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { miniProductFeedBlock } from './index.js'
import { miniProductFeedDef } from './mini-product-feed.contract.js'

const defaultProps = miniProductFeedDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: 'mini商详滑卡（25708:152116）',
    render: () => miniProductFeedBlock.render(miniProductFeedBlock.props.parse(defaultProps), demoBlockContext('mini-product-feed-1')),
  },
  {
    // 空态：没有角标（`badges` 允许为空数组）
    name: 'no-badges',
    label: '无角标（空态）',
    render: () =>
      miniProductFeedBlock.render(
        miniProductFeedBlock.props.parse({
          image: placeholderImage('白萝卜', 300, 300),
          imageCounter: '1/6',
          reviewCountText: '评价 (1000+)',
          reviewQuote: '“清甜脆爽炖汤特别香，孩子很爱吃”',
          memberPrice: '4.90',
          normalPrice: '5.90',
          unit: '/份',
          recentOrderText: '3分钟前有人下单',
          badges: [],
          title: '云南剑川高原白萝卜 500g',
          rankText: '根茎菜人气榜·第2名',
          cartCount: 2,
        }),
        demoBlockContext('mini-product-feed-no-badges'),
      ),
  },
  {
    // 边界：购物车为空
    name: 'zero-cart',
    label: '购物车为空',
    render: () =>
      miniProductFeedBlock.render(
        miniProductFeedBlock.props.parse({
          image: placeholderImage('白萝卜', 300, 300),
          imageCounter: '1/6',
          reviewCountText: '评价 (1000+)',
          reviewQuote: '“清甜脆爽炖汤特别香，孩子很爱吃”',
          memberPrice: '4.90',
          normalPrice: '5.90',
          unit: '/份',
          recentOrderText: '3分钟前有人下单',
          badges: ['买手严选', '新品'],
          title: '云南剑川高原白萝卜 500g',
          rankText: '根茎菜人气榜·第2名',
          cartCount: 0,
        }),
        demoBlockContext('mini-product-feed-zero-cart'),
      ),
  },
  {
    // 异常：购物车件数很多
    name: 'many-cart',
    label: '购物车件数很多（异常）',
    render: () =>
      miniProductFeedBlock.render(
        miniProductFeedBlock.props.parse({
          image: placeholderImage('白萝卜', 300, 300),
          imageCounter: '1/6',
          reviewCountText: '评价 (1000+)',
          reviewQuote: '“清甜脆爽炖汤特别香，孩子很爱吃”',
          memberPrice: '4.90',
          normalPrice: '5.90',
          unit: '/份',
          recentOrderText: '3分钟前有人下单',
          badges: ['买手严选', '新品'],
          title: '云南剑川高原白萝卜 500g',
          rankText: '根茎菜人气榜·第2名',
          cartCount: 128,
        }),
        demoBlockContext('mini-product-feed-many-cart'),
      ),
  },
]
