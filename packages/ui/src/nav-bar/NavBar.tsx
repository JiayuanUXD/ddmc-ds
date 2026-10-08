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

const sideStyle: CSSProperties = { width: vars.navBar.sideWidth }

const markers = componentMarkers(navBarMeta)

/**
 * 二级及以下页面顶部导航栏：`appearance="immersive"` 时透明背景+反白图标，用于叠在商品主图上
 * （按滚动渐变过渡到 standard 的行为放到阶段 4，见 rules.md）。
 *
 * 本组件的实际高度由 `py-9`（`space.9`，上下各一份）+ 图标 `size.24` 撑出（42px），不是一个显式
 * `height` 样式——组件值 `nav-bar.height`（fix round 1，P3-R18，`packages/tokens/src/component/
 * nav-bar.json`，引用 ddds `标题栏.tsx` 第 4 行）目前只供 `Menu`（菜单顶部偏移）消费，本组件自身
 * 的布局不引用它，也不需要因为多了这个 token 而改动。以后如果本组件自己也需要引用高度（比如页面
 * 布局要在 NavBar 下方留出确切间距），可以直接复用这个 token，不用另外登记。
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
    >
      <div className="flex shrink-0 items-center px-9 py-9" style={sideStyle}>
        {leftAction !== 'none' && (
          <OptionalPressable aria-label={leftAction === 'close' ? '关闭' : '返回'} onPress={onBack} className="flex">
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
                {badge != null && (
                  <Badge type={badge.type ?? 'count'} size="small" count={badge.count} max={badge.max} showZero={badge.showZero} text={badge.text} bordered className="absolute -top-4 -right-4" />
                )}
              </OptionalPressable>
            )}
            {showService && (
              // 接手 T13：订单详情标题栏右侧「Headphones」24（25708:176044，描边 #1A1A1A → icon-primary），与其它图标入口同样排在右侧区里（gap 18、pad 9）
              <OptionalPressable aria-label="客服" data-part="service" onPress={onServicePress} className="flex">
                <Icon name="Headphones" size={24} className={iconClassName} />
              </OptionalPressable>
            )}
          </>
        )}
      </div>
    </div>
  )
}
