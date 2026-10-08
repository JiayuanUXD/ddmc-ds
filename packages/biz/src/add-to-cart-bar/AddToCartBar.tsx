import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeData } from '@ddmc-ds/ui'
import { Badge, Button, Icon, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { addToCartBarMeta } from './add-to-cart-bar.meta.js'
import aiIcon from './assets/ai.svg'

export interface AddToCartBarProps {
  /** 购物车图标上的角标（CONVENTIONS.md §7：Badge 数据形状，与 CartButton/NavBar/TabBar 统一）；
   * 不传不显示。原名 cartCount（number，必填） */
  badge?: BadgeData
  /** 缺货：加购按钮置灰（Button 的 disabled 态）且不触发 onPress，文案变为"到货提醒"。默认 false */
  outOfStock?: boolean
  /** 收藏态：控制收藏图标的选中样式。默认 false */
  favorited?: boolean
  /** 主操作「加入购物车」（CONVENTIONS §2：主操作叫 onPress；原名 onAdd） */
  onPress?: () => void
  /** 点击购物车图标（次要点击目标 on<Target>Press；原名 onCart） */
  onCartPress?: () => void
  /** 点击收藏图标（原名 onFavorite） */
  onFavoritePress?: () => void
  /** 点击 AI 助手（原名 onAssistant） */
  onAssistantPress?: () => void
  className?: string
}

const barStyle: CSSProperties = {
  borderTopWidth: vars.size['0-5'],
  borderTopStyle: 'solid',
  borderTopColor: vars.color.border.subtle,
}

// AI 提示条的非对称圆角：右上/左上/右下三个角用组件值 ai-badge-radius（7px），左下角沿用已有的
// dimension.2 阶梯值（radius['2']）——朝向 AI 图标一侧做出"对话气泡"尖角，与 ddds 一致
const aiBadgeStyle: CSSProperties = {
  font: vars.addToCartBar.aiBadgeText,
  borderTopLeftRadius: vars.addToCartBar.aiBadgeRadius,
  borderTopRightRadius: vars.addToCartBar.aiBadgeRadius,
  borderBottomRightRadius: vars.addToCartBar.aiBadgeRadius,
  borderBottomLeftRadius: vars.radius['2'],
}

const markers = componentMarkers(addToCartBarMeta)

/**
 * 商详底部固定操作栏：左侧购物车/收藏/AI 助手三个图标入口，右侧加入购物车主按钮（见 rules.md）。
 * 三个图标入口用 `OptionalPressable`：回调提供时是原生 `<button>`（键盘 Tab 能聚焦、Enter/Space
 * 能触发），回调缺席时是视觉相同但不可交互的 `<span>`（P1-R11，不允许出现看起来能点、其实是空操作
 * 的可聚焦控件；见 packages/ui/src/pressable/rules.md）。AI 入口用 ddds 迁移来的品牌资源图
 * （`assets/ai.svg`），不是 `Icon` 集合里的通用图标。
 */
export function AddToCartBar({
  badge,
  outOfStock = false,
  favorited = false,
  onPress,
  onCartPress,
  onFavoritePress,
  onAssistantPress,
  className,
}: AddToCartBarProps) {
  return (
    <div {...markers} className={['flex w-full items-center gap-24 bg-card py-6 pl-16 pr-9', className].filter(Boolean).join(' ')} style={barStyle}>
      <div className="flex shrink-0 items-center gap-18">
        <OptionalPressable aria-label="购物车" onPress={onCartPress} className="hit-area-min-s relative flex text-center">
          <Icon name="Cart" size={24} className="icon-primary" />
          {badge != null && (
            <Badge type={badge.type ?? 'count'} size="small" count={badge.count} max={badge.max} showZero={badge.showZero} text={badge.text} className="absolute -right-6 -top-6" />
          )}
        </OptionalPressable>
        {/* aria-pressed 报收藏状态（整体评审 I-3：原来只换图标颜色，读屏读不出）；没接 onFavoritePress 时是不可交互的 span，不带它 */}
        <OptionalPressable aria-label="收藏" aria-pressed={onFavoritePress ? Boolean(favorited) : undefined} onPress={onFavoritePress} className="hit-area-min-y relative flex text-center">
          <Icon name="Star" size={24} className={favorited ? 'text-price' : 'icon-primary'} />
        </OptionalPressable>
        <OptionalPressable aria-label="AI助手" onPress={onAssistantPress} className="hit-area-min-e relative flex text-center">
          <img src={aiIcon} alt="" className="size-24" />
          <span className="absolute left-9 -top-8 whitespace-nowrap bg-status-error px-3 py-2 text-inverse" style={aiBadgeStyle}>
            AI助手
          </span>
        </OptionalPressable>
      </div>
      <div className="min-w-0 flex-1">
        <Button size="xlarge" fullWidth disabled={outOfStock} onPress={onPress}>
          {outOfStock ? '到货提醒' : '加入购物车'}
        </Button>
      </div>
    </div>
  )
}
