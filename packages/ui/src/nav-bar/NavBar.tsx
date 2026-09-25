import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { navBarContract } from './nav-bar.contract.js'

export type NavBarLeftAction = 'back' | 'close' | 'none'
export type NavBarAppearance = 'standard' | 'immersive'

export interface NavBarProps {
  /** standard=白底深色图标（默认），immersive=透明背景+反白图标（叠在主图上） */
  appearance?: NavBarAppearance
  /** 左侧操作：back=返回（默认）、close=关闭、none=无 */
  leftAction?: NavBarLeftAction
  onBack?: () => void
  /** 标题：居中单行，超长省略号截断 */
  title?: string
  /** 右侧文案，与图标入口（购物车/分享）互斥 */
  rightText?: string
  onRightTextPress?: () => void
  showCart?: boolean
  /** 购物车角标数量，大于 0 时显示；大于 99 显示 99+ */
  cartBadge?: number
  onCartPress?: () => void
  showShare?: boolean
  onSharePress?: () => void
  className?: string
}

const sideStyle: CSSProperties = { width: vars.navBar.sideWidth }

const markers = componentMarkers(navBarContract)

function CartBadge({ count }: { count: number }) {
  const label = count > 99 ? '99+' : String(count)
  const isWide = count > 9
  return (
    <span
      className={['absolute -top-4 -right-4 flex h-14 min-w-14 items-center justify-center rounded-full bg-status-error', isWide && 'px-3'].filter(Boolean).join(' ')}
      style={{ borderWidth: vars.size['1'], borderStyle: 'solid', borderColor: vars.color.text.inverse }}
    >
      <span className="text-inverse" style={{ font: vars.navBar.badgeText }}>
        {label}
      </span>
    </span>
  )
}

/**
 * 二级及以下页面顶部导航栏：`appearance="immersive"` 时透明背景+反白图标，用于叠在商品主图上
 * （按滚动渐变过渡到 standard 的行为放到阶段 4，见 rules.md）。
 */
export function NavBar({
  appearance = 'standard',
  leftAction = 'back',
  onBack,
  title,
  rightText,
  onRightTextPress,
  showCart = false,
  cartBadge,
  onCartPress,
  showShare = false,
  onSharePress,
  className,
}: NavBarProps) {
  const immersive = appearance === 'immersive'
  const iconClassName = immersive ? 'icon-inverse' : 'icon-primary'
  const textClassName = immersive ? 'text-inverse' : 'text-primary'

  return (
    <div
      {...markers}
      className={['flex w-full items-center justify-between', immersive ? 'bg-transparent' : 'bg-card', className].filter(Boolean).join(' ')}
    >
      <div className="flex shrink-0 items-center px-9 py-9" style={sideStyle}>
        {leftAction !== 'none' && (
          <OptionalPressable aria-label={leftAction === 'close' ? '关闭' : '返回'} onPress={onBack} className="flex">
            <Icon name={leftAction === 'close' ? 'Close' : 'Left 2'} size={24} className={iconClassName} />
          </OptionalPressable>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center overflow-hidden">
        {title != null && <span className={`type-header-16 overflow-hidden text-ellipsis whitespace-nowrap ${textClassName}`}>{title}</span>}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-18 px-9 py-9" style={sideStyle}>
        {rightText != null ? (
          <OptionalPressable onPress={onRightTextPress} className={`type-header-16 whitespace-nowrap ${textClassName}`}>
            {rightText}
          </OptionalPressable>
        ) : (
          <>
            {showShare && (
              <OptionalPressable aria-label="分享" onPress={onSharePress} className="flex">
                <Icon name="Share" size={24} className={iconClassName} />
              </OptionalPressable>
            )}
            {showCart && (
              <OptionalPressable aria-label="购物车" onPress={onCartPress} className="relative flex">
                <Icon name="Cart" size={24} className={iconClassName} />
                {cartBadge != null && cartBadge > 0 && <CartBadge count={cartBadge} />}
              </OptionalPressable>
            )}
          </>
        )}
      </div>
    </div>
  )
}
