import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeData } from '../badge/Badge.js'
import { Badge } from '../badge/Badge.js'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { OptionalPressable, Pressable } from '../pressable/Pressable.js'
import { cartButtonMeta } from './cart-button.meta.js'
import { CART_ICON_INSETS } from './layers.js'
import shapeLarge from './assets/shape-large.svg?raw'
import shapeMedium from './assets/shape-medium.svg?raw'
import shapeSmall from './assets/shape-small.svg?raw'
import oosLarge from './assets/oos-large.svg?raw'
import oosMedium from './assets/oos-medium.svg?raw'
import oosSmall from './assets/oos-small.svg?raw'
import './cart-button.css'

export type CartButtonSize = 'large' | 'medium' | 'small'
/** CONVENTIONS.md §6：禁用态改用独立的 disabled 布尔值，不再是这个枚举的第三个成员——见下方
 * `disabled` prop；`state` 只表达与"是否禁用"正交的视觉变体（默认可购买 / 缺货订阅提醒）。 */
export type CartButtonState = 'default' | 'out-of-stock'

export interface CartButtonProps {
  /** 尺寸：large=26px（大尺寸商品卡片，默认）、medium=22px（中尺寸商品卡片）、small=18px（小尺寸/紧凑列表） */
  size?: CartButtonSize
  /** 按钮状态：default=默认可购买（默认）、out-of-stock=缺货加购（点击订阅到货提醒） */
  state?: CartButtonState
  /** 禁用：不可选中，不触发 onPress，原生 disabled（CONVENTIONS.md §6：原来是 state 的第三个成员
   * "disabled"，现在改成独立布尔值，与 state 正交——视觉上仍然是灰色填充，与 state 无关）。默认 false */
  disabled?: boolean
  /** 购物车数量角标；不传不显示（CONVENTIONS.md §7：Badge 数据形状，与 NavBar/AddToCartBar/TabBar 统一） */
  badge?: BadgeData
  onPress?: () => void
  /** 无障碍名称；默认按 state 给出中文名，可覆盖 */
  'aria-label'?: string
  className?: string
}

interface SizeSpec {
  sizeVar: string
  iconSize: 11 | 14 | 16
  shape: string
  oosShape: string
}

const SIZE_SPEC: Record<CartButtonSize, SizeSpec> = {
  large: { sizeVar: vars.cartButton.sizeLarge, iconSize: 16, shape: shapeLarge, oosShape: oosLarge },
  medium: { sizeVar: vars.cartButton.sizeMedium, iconSize: 14, shape: shapeMedium, oosShape: oosMedium },
  small: { sizeVar: vars.cartButton.sizeSmall, iconSize: 11, shape: shapeSmall, oosShape: oosSmall },
}

const DEFAULT_ARIA_LABEL: Record<CartButtonState, string> = {
  default: '加入购物车',
  'out-of-stock': '到货提醒',
}

// disabled 时图标固定 icon-inverse（灰色填充背景上的白色图标，与旧枚举 state="disabled" 的视觉
// 完全一致），与 state 无关；非 disabled 时按 state 取色。
const ICON_COLOR_CLASS: Record<CartButtonState, string> = {
  default: 'icon-inverse',
  'out-of-stock': 'icon-secondary',
}

const markers = componentMarkers(cartButtonMeta)

/** 原始 SVG 的轮廓、原生尺寸不变；绘制颜色绑定已有浅深色变量。 */
function CartButtonBackground({ state, disabled, spec }: { state: CartButtonState; disabled: boolean; spec: SizeSpec }) {
  const oos = !disabled && state === 'out-of-stock'
  const source = oos ? spec.oosShape : spec.shape
  const svg = source
    .replace(/fill="(?:#[0-9A-Fa-f]{3,8}|white)"/g, 'fill="currentColor"')
    .replace(/stroke="#[0-9A-Fa-f]{3,8}"/g, 'stroke="var(--cart-button-oos-stroke)"')
  return <span aria-hidden data-part="cart-button-fill" className="ddmc-cart-button-shape absolute inset-0" style={{ color: disabled ? vars.cartButton.disabledFill : oos ? vars.color.bg.card : vars.cartButton.fill }} dangerouslySetInnerHTML={{ __html: svg }} />
}

/**
 * 商品卡片右下角的加购入口，首次加购场景专用（见 rules.md）。内部用 `Pressable`（原生 `<button>`）
 * 承担交互；背景使用 Figma 原始连续曲线 SVG，图标与购物车数量角标都是它的兄弟层（不嵌套在
 * 背景的裁切范围里），角标可以"跳出"背景边界。
 */
export function CartButton({
  size = 'large',
  state = 'default',
  disabled = false,
  badge,
  onPress,
  'aria-label': ariaLabelProp,
  className,
}: CartButtonProps) {
  const spec = SIZE_SPEC[size]
  const ariaLabel = ariaLabelProp ?? DEFAULT_ARIA_LABEL[state]
  const iconColorClass = disabled ? 'icon-inverse' : ICON_COLOR_CLASS[state]
  const sizeStyle: CSSProperties = { width: spec.sizeVar, height: spec.sizeVar }
  const rootClassName = ['hit-area-min relative inline-flex shrink-0 items-center justify-center text-center', className].filter(Boolean).join(' ')

  const content = (
    <>
      <CartButtonBackground state={state} disabled={disabled} spec={spec} />
      <span className="absolute flex" style={disabled && size === 'large' ? CART_ICON_INSETS.largeDisabled : CART_ICON_INSETS[size]}>
        <Icon name="Cart" size={spec.iconSize} className={iconColorClass} />
      </span>
      {badge != null && <Badge type={badge.type ?? 'count'} size="small" count={badge.count} max={badge.max} showZero={badge.showZero} text={badge.text} className={`absolute -top-3 pb-1 ${size === 'medium' && (disabled || state === 'out-of-stock') ? '-right-2' : '-right-3'}`} />}
    </>
  )

  // 禁用态用原生 `disabled`（不聚焦、不响应）；没有 `onPress` 又没有禁用时用 `OptionalPressable`
  // 渲染成视觉相同的 `<span>`（P1-R11 / CONVENTIONS §4：不能出现"看着能点、其实什么都不会发生"的
  // 可聚焦控件——阶段 4–5 修复波 Track 3 发现 ProductCard 的加购按钮在没有 onCartPress 时仍然可点）。
  if (!disabled) {
    return (
      <OptionalPressable
        {...markers}
        onPress={onPress}
        aria-label={ariaLabel}
        className={rootClassName}
        style={sizeStyle}
      >
        {content}
      </OptionalPressable>
    )
  }

  return (
    <Pressable
      {...markers}
      disabled
      onPress={onPress}
      aria-label={ariaLabel}
      className={rootClassName}
      style={sizeStyle}
    >
      {content}
    </Pressable>
  )
}
