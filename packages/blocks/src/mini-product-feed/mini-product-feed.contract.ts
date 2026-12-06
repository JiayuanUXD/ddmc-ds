import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const miniProductFeedProps = z.object({
  image: z.string().meta({ label: '商品主图' }),
  imageCounter: z.string().default('1/6').meta({ label: '轮播计数' }),
  reviewCountText: z.string().default('评价 (1000+)').meta({ label: '评价数文案' }),
  reviewQuote: z.string().default('“这种鲜啤酒真的太好喝啦”').meta({ label: '精选评价语录' }),
  memberPrice: z.string().default('19.86').meta({ label: '绿卡价' }),
  normalPrice: z.string().default('14.51').meta({ label: '参考价' }),
  unit: z.string().default('/桶').meta({ label: '单位' }),
  recentOrderText: z.string().default('3分钟前有人下单').meta({ label: '实时下单提示' }),
  badges: z.array(z.string()).default(['买手严选', '新品']).meta({ label: '标题前标签' }),
  title: z.string().default('叮咚自研精酿啤酒 300ml').meta({ label: '商品标题' }),
  rankText: z.string().default('啤酒人气榜·第2名').meta({ label: '榜单文案' }),
  cartCount: z.number().int().default(10).meta({ label: '购物车角标数' }),
})

export const miniProductFeedDef = blockDef({
  name: 'MiniProductFeed',
  label: 'mini商详卡片流',
  version: '1.0.0',
  status: 'draft',
  summary: '沉浸式滑卡 mini 商详视图，包含大图轮播、评价金句、绿卡价、榜单横条与底部加购操作栏',
  source: 'packages/blocks/src/mini-product-feed',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:152116' },
  props: miniProductFeedProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '返回' },
    { name: 'share', label: '分享' },
    { name: 'addCart', label: '加入购物车' },
    { name: 'cartPress', label: '打开购物车' },
    { name: 'favorite', label: '收藏' },
  ],
  variants: [
    {
      name: 'default',
      label: 'mini商详滑卡（25708:152116）',
      props: {
        image: placeholderImage('精酿啤酒', 360, 360),
        imageCounter: '1/6',
        reviewCountText: '评价 (1000+)',
        reviewQuote: '“这种鲜啤酒真的太好喝啦”',
        memberPrice: '19.86',
        normalPrice: '14.51',
        unit: '/桶',
        recentOrderText: '3分钟前有人下单',
        badges: ['买手严选', '新品'],
        title: '叮咚自研精酿啤酒 300ml',
        rankText: '啤酒人气榜·第2名',
        cartCount: 10,
      },
    },
    {
      // 空态：没有角标（`badges` 允许为空数组）
      name: 'no-badges',
      label: '无角标（空态）',
      props: {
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
      },
    },
    {
      // 边界：购物车为空
      name: 'zero-cart',
      label: '购物车为空',
      props: {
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
      },
    },
    {
      // 异常：购物车件数很多
      name: 'many-cart',
      label: '购物车件数很多（异常）',
      props: {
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
      },
    },
  ],
})

export default miniProductFeedDef
