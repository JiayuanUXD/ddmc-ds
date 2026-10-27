import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeData } from '../badge/Badge.js'
import { Badge } from '../badge/Badge.js'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { navBarMeta } from './nav-bar.meta.js'

export type NavBarLeftAction = 'back' | 'close' | 'none'
export type NavBarAppearance = 'standard' | 'immersive'
export type NavBarTitleSize = 'medium' | 'large'

export interface NavBarProps {
  /** standard=白底深色图标（默认），immersive=透明背景+反白图标（叠在主图上） */
  appearance?: NavBarAppearance
  /** 左操作：back=返回（默认）、close=关闭、none=无 */
  leftAction?: NavBarLeftAction
  onBack?: () => void
  /** 标题：居中单行，超长省略号截断 */
  title?: string
  /** 标题档位（接手 T12）：medium=16/18/500（默认，type-header-16）；large=18/22/600（nav-bar.title-large，Figma 提单页标题 25720:188904） */
  titleSize?: NavBarTitleSize
  /** 右侧文案，与图标入口（购物车/分享）互斥 */
  rightText?: string
  onRightTextPress?: () => void
  showCart?: boolean
  /** 购物车角标（CONVENTIONS.md §7：Badge 数据形状，与 CartButton/AddToCartBar/TabBar 统一），原名 cartBadge */
  badge?: BadgeData
  onCartPress?: () => void
  showShare?: boolean
  onSharePress?: () => void
  /** 右侧客服图标入口（接手 T13，Figma AJikPirZmrpaP59L6Gqhnn 订单详情标题栏 25708:176038 右侧 Headphones 24，25708:176044） */
  showService?: boolean
  onServicePress?: () => void
  className?: string
}

const sideStyle: CSSProperties = { minWidth: vars.navBar.sideWidth }

const markers = componentMarkers(navBarMeta)

/**
 * 二级及以下页面顶部导航栏：`appearance="immersive"` 时透明背景+反白图标，用于叠在商品主图上。
 * 沉浸式的可读性保护（顶部渐变 scrim）由骨架 `SecondaryTemplate` 加，组件本身只决定文字与图标的颜色
 * —— 状态栏在 NavBar 之外，只有骨架同时持有两者。
 *
 * 高度：根节点用 `min-height` 引用组件值 `nav-bar.height`（42px，出处见 `packages/tokens/src/component/
 * nav-bar.json`），不再靠内部内边距和图标撑出来。以前没有显式高度时，`leftAction="none"` 且右侧没有
 * 图标会塌到标题行高 18px，`titleSize="large"` 无图标时是 40px，同一组件出现三套高度。
 * 用 `min-height` 而不是 `height`：大号标题行高 22 时上下留白自然，将来标题换行也能撑开。
 * 同一个值也被 `Menu` 用来算菜单顶部偏移。
 */
export function NavBar({
  appearance = 'standard',
  leftAction = 'back',
  onBack,
  title,
  titleSize = 'medium',
  rightText,
  onRightTextPress,
  showCart = false,
  badge,
  onCartPress,
  showShare = false,
  onSharePress,
  showService = false,
  onServicePress,
  className,
}: NavBarProps) {
  const immersive = appearance === 'immersive'
  const iconClassName = immersive ? 'icon-inverse' : 'icon-primary'
  const textClassName = immersive ? 'text-inverse' : 'text-primary'

  return (
    <div
      {...markers}
      className={['flex w-full items-center justify-between', immersive ? 'bg-transparent' : 'bg-card', className].filter(Boolean).join(' ')}
      style={{ minHeight: vars.navBar.height }}
    >
      <div className="flex shrink-0 items-center px-9 py-9" style={sideStyle}>
        {leftAction !== 'none' && (
          <OptionalPressable
            aria-label={leftAction === 'close' ? '关闭' : '返回'}
            onPress={onBack}
            className="relative flex hit-area-min-e"
          >
            <Icon name={leftAction === 'close' ? 'Close' : 'Left 2'} size={24} className={iconClassName} />
          </OptionalPressable>
        )}
      </div>

      <div className="flex flex-1 items-center justify-center overflow-hidden">
        {title != null && (
          <span
            className={`${titleSize === 'large' ? '' : 'type-header-16 '}overflow-hidden text-ellipsis whitespace-nowrap ${textClassName}`}
            style={titleSize === 'large' ? { font: vars.navBar.titleLarge } : undefined}
          >
            {title}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-18 px-9 py-9" style={sideStyle}>
        {rightText != null ? (
          <OptionalPressable onPress={onRightTextPress} className={`type-header-16 relative whitespace-nowrap hit-area-min-y ${textClassName}`}>
            {rightText}
          </OptionalPressable>
        ) : (
          <>
            {showShare && (
              <OptionalPressable aria-label="分享" onPress={onSharePress} className="relative flex hit-area-min-y">
                <Icon name="Share" size={24} className={iconClassName} />
              </OptionalPressable>
            )}
            {showCart && (
              <OptionalPressable aria-label="购物车" onPress={onCartPress} className="relative flex hit-area-min-y">
                <Icon name="Cart" size={24} className={iconClassName} />
                {badge != null && (
                  <Badge type={badge.type ?? 'count'} size="small" count={badge.count} max={badge.max} showZero={badge.showZero} text={badge.text} bordered className="absolute -top-4 -right-4" />
                )}
              </OptionalPressable>
            )}
            {showService && (
              // 接手 T13：订单详情标题栏右侧「Headphones」24（25708:176044，描边 #1A1A1A → icon-primary），与其它图标入口同样排在右侧区里（gap 18、pad 9）
              <OptionalPressable aria-label="客服" data-part="service" onPress={onServicePress} className="relative flex hit-area-min-y">
                <Icon name="Headphones" size={24} className={iconClassName} />
              </OptionalPressable>
            )}
          </>
        )}
      </div>
    </div>
  )
}
