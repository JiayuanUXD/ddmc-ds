// 节点安全的定义数据（不含 render）。参考设计稿「底部加购栏」（Figma AJikPirZmrpaP59L6Gqhnn 25708:143283）。
// 本楼层是 @ddmc-ds/biz 的 AddToCartBar 的薄封装（透传其 props/events），不提供"按钮文案"自定义参数
// （AddToCartBar 的文案固定为"加入购物车"/"到货提醒"，见 biz 的决策说明）。
import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const bottomActionBarProps = z.object({
  badge: badgeDataSchema.optional().meta({
    label: '购物车角标',
    description: '透传给 AddToCartBar；不传不显示（原名 cartCount，number）',
  }),
  outOfStock: z.boolean().optional().meta({ label: '缺货', description: '透传给 AddToCartBar；加购按钮置灰、文案变为"到货提醒"，默认 false' }),
  favorited: z.boolean().optional().meta({ label: '已收藏', description: '透传给 AddToCartBar 的收藏图标选中态，默认 false' }),
})

export const bottomActionBarDef = blockDef({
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
    { name: 'default', label: '默认（正常可售）', props: { badge: { count: 2 } } },
    { name: 'out-of-stock', label: '缺货', props: { outOfStock: true } },
    // 空态：购物车为空，不传 badge（角标不渲染）
    { name: 'empty-cart', label: '购物车为空（不显示角标）', props: {} },
    // 多状态：已收藏（收藏图标选中态）
    { name: 'favorited', label: '已收藏', props: { badge: { count: 2 }, favorited: true } },
    // 异常：角标数量超过上限，按 max 显示「99+」
    { name: 'badge-overflow', label: '角标超过上限（显示 99+）', props: { badge: { count: 128, max: 99 } } },
  ],
})
