import { z } from 'zod'
import { badgeDataSchema, defineContract } from '@ddmc-ds/ui/contracts'
import { addToCartBarMeta } from './add-to-cart-bar.meta.js'

export const addToCartBarContract = defineContract({
  ...addToCartBarMeta,
  label: '加购栏',
  layer: 'biz',
  status: 'draft',
  summary: '商品详情页底部固定操作栏：购物车/收藏/AI 助手入口 + 加入购物车主按钮',
  source: 'packages/biz/src/add-to-cart-bar',
  props: z.object({
    badge: badgeDataSchema.optional().meta({
      label: '购物车角标',
      description: '不传不显示（原名 cartCount，number，必填）',
    }),
    outOfStock: z.boolean().optional().meta({
      label: '缺货',
      description: '加购按钮置灰（Button 的 disabled 态）且不触发 onAdd，文案变为"到货提醒"；默认 false',
    }),
    favorited: z.boolean().optional().meta({ label: '已收藏', description: '收藏图标的选中态；默认 false' }),
  }),
  callbacks: [
    { name: 'onAdd', label: '加入购物车回调' },
    { name: 'onCart', label: '点击购物车图标回调' },
    { name: 'onFavorite', label: '点击收藏图标回调' },
    { name: 'onAssistant', label: '点击 AI 助手回调' },
  ],
  variants: [
    { name: 'default', label: '默认（正常可售）', props: { badge: { count: 2 } } },
    { name: 'empty-cart', label: '购物车为空', props: {} },
    { name: 'out-of-stock', label: '缺货', props: { outOfStock: true } },
    { name: 'favorited', label: '已收藏', props: { badge: { count: 2 }, favorited: true } },
  ],
  states: [
    { name: 'default', label: '默认（正常可售）' },
    { name: 'out-of-stock', label: '缺货' },
  ],
})
