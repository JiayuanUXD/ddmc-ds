// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/底部加购栏/index.tsx`。
// 本楼层是 @ddmc-ds/biz 的 AddToCartBar 的薄封装（透传其 props/events），ddds 原有的"按钮文案"
// 自定义参数在新版 AddToCartBar 里已不存在（文案固定为"加入购物车"/"到货提醒"，见 biz 的决策说明），
// 因此不再保留。
import { z } from 'zod'
import type { BlockDef } from '../define.js'

export const bottomActionBarProps = z.object({
  cartCount: z.number().meta({ label: '购物车数量', description: '透传给 AddToCartBar；大于 0 时购物车图标显示数量徽标' }),
  outOfStock: z.boolean().optional().meta({ label: '缺货', description: '透传给 AddToCartBar；加购按钮置灰、文案变为"到货提醒"，默认 false' }),
  favorited: z.boolean().optional().meta({ label: '已收藏', description: '透传给 AddToCartBar 的收藏图标选中态，默认 false' }),
})

export const bottomActionBarDef = {
  name: 'BottomActionBar',
  label: '底部加购栏',
  version: '1.0.0',
  status: 'draft',
  summary: '商详底部固定操作栏，透传 @ddmc-ds/biz 的 AddToCartBar',
  source: 'packages/blocks/src/bottom-action-bar',
  props: bottomActionBarProps,
  slots: ['footer'],
  events: [
    { name: 'add', label: '加入购物车' },
    { name: 'cart', label: '点击购物车' },
    { name: 'favorite', label: '点击收藏' },
    { name: 'assistant', label: '点击 AI 助手' },
  ],
  variants: [
    { name: 'default', label: '默认（正常可售）', props: { cartCount: 2 } },
    { name: 'out-of-stock', label: '缺货', props: { cartCount: 0, outOfStock: true } },
  ],
} satisfies Omit<BlockDef<typeof bottomActionBarProps.shape>, 'render'>
