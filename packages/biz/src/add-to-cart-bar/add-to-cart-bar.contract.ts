import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'

export const addToCartBarContract = defineContract({
  name: 'AddToCartBar',
  label: '加购栏',
  layer: 'biz',
  version: '1.0.0',
  status: 'stable',
  summary: '商品详情页底部固定操作栏：购物车/收藏/AI 助手入口 + 加入购物车主按钮',
  props: z.object({
    cartCount: z.number().meta({
      label: '购物车数量',
      description: '购物车图标上的数量徽标；大于 0 时显示，等于 0 不显示，大于 99 显示 "99+"',
    }),
    outOfStock: z.boolean().optional().meta({
      label: '缺货',
      description: '加购按钮置灰（Button 的 disabled 态）且不触发 onAdd，文案变为"到货提醒"；默认 false',
    }),
    favorited: z.boolean().optional().meta({ label: '已收藏', description: '收藏图标的选中态；默认 false' }),
    onAdd: z.custom<() => void>().optional().meta({ label: '加入购物车回调' }),
    onCart: z.custom<() => void>().optional().meta({ label: '点击购物车图标回调' }),
    onFavorite: z.custom<() => void>().optional().meta({ label: '点击收藏图标回调' }),
    onAssistant: z.custom<() => void>().optional().meta({ label: '点击 AI 助手回调' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    { name: 'default', label: '默认（正常可售）', props: { cartCount: 2 } },
    { name: 'empty-cart', label: '购物车为空', props: { cartCount: 0 } },
    { name: 'out-of-stock', label: '缺货', props: { cartCount: 0, outOfStock: true } },
    { name: 'favorited', label: '已收藏', props: { cartCount: 2, favorited: true } },
  ],
  states: ['default', 'outOfStock'],
  events: [
    { name: 'add', label: '加入购物车' },
    { name: 'cart', label: '点击购物车' },
    { name: 'favorite', label: '点击收藏' },
    { name: 'assistant', label: '点击 AI 助手' },
  ],
})
