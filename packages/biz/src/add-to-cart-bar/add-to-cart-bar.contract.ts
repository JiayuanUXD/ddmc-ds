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
      description: '加购按钮置灰（Button 的 disabled 态）且不触发 onPress，文案变为"到货提醒"；默认 false',
    }),
    favorited: z.boolean().optional().meta({ label: '已收藏', description: '收藏图标的选中态；默认 false' }),
  }),
  // CONVENTIONS §2（接手 T4 改名）：主操作「加入购物车」叫 onPress，三个次要点击目标叫 on<Target>Press。
  // 原名 onAdd、onCart、onFavorite、onAssistant；BottomActionBar 楼层的事件名 add/cart/favorite/assistant 是页面配置的公开接口，不改。
  callbacks: [
    { name: 'onPress', label: '加入购物车回调', description: '点击主按钮「加入购物车」触发；缺货（outOfStock）时按钮禁用，不触发。原名 onAdd' },
    { name: 'onCartPress', label: '点击购物车图标回调', description: '原名 onCart' },
    { name: 'onFavoritePress', label: '点击收藏图标回调', description: '原名 onFavorite' },
    { name: 'onAssistantPress', label: '点击 AI 助手回调', description: '原名 onAssistant' },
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
