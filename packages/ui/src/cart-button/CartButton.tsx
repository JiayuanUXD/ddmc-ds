import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { BadgeData } from '../badge/Badge.js'
import { Badge } from '../badge/Badge.js'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { OptionalPressable, Pressable } from '../pressable/Pressable.js'
import { Squircle } from '../squircle/Squircle.js'
import { cartButtonMeta } from './cart-button.meta.js'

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
  iconSize: 12 | 16
}

// medium/small 两档按钮（22px/18px）的图标固定用 12px：Icon 组件的尺寸只有 12/16/24/32 四档枚举，
// ddds 原本这两档分别用 14px/11px（sizeMap.iconPx），都不在这个枚举里；改用最接近的可用尺寸 12px
// 近似（残留偏差见 rules.md「与 ddds 的差异」与 task-5-report.md 对比表），不引入内联 SVG 或裁剪缩放
const SIZE_SPEC: Record<CartButtonSize, SizeSpec> = {
  large: { sizeVar: vars.cartButton.sizeLarge, iconSize: 16 },
  medium: { sizeVar: vars.cartButton.sizeMedium, iconSize: 12 },
  small: { sizeVar: vars.cartButton.sizeSmall, iconSize: 12 },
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

/** 纯色叠层：铺满父容器（需要父级是 Squircle 或已被 Squircle 裁切的容器），用于 Squircle 自身不支持
 * `style` prop 时，把一个只有工具类里没有的颜色（组件值）画成裁切后的形状——`disabled` 的灰色填充、
 * `out-of-stock` 的描边色都靠它画出来。 */
function ColorFill({ color }: { color: string }) {
  return <span aria-hidden className="absolute inset-0" style={{ backgroundColor: color }} />
}

/** 背景形状层：`disabled` 时单层灰色填充，与 `state` 无关（CONVENTIONS.md §6，与旧枚举成员
 * `state="disabled"` 视觉一致）；否则默认态是单层 Squircle 实心填充，缺货加购是"外层描边色 + 内层
 * 白色"两层同心 Squircle（都退化为正圆，见 squircle/rules.md 的 radius="full"），模拟 ddds 的 0.5px
 * 描边——Squircle 组件本身不暴露 border/stroke，用两层同色块叠出一个视觉上的圆环。 */
function CartButtonBackground({ state, disabled }: { state: CartButtonState; disabled: boolean }) {
  if (disabled) {
    return (
      <Squircle radius="full" className="absolute inset-0">
        <ColorFill color={vars.cartButton.disabledFill} />
      </Squircle>
    )
  }

  if (state === 'out-of-stock') {
    return (
      <Squircle radius="full" className="absolute inset-0">
        <ColorFill color={vars.cartButton.oosStroke} />
        <div className="absolute" style={{ inset: vars.size['0-5'] }}>
          <Squircle radius="full" className="h-full w-full bg-card" />
        </div>
      </Squircle>
    )
  }

  return <Squircle radius="full" className="absolute inset-0 bg-brand" />
}

/**
 * 商品卡片右下角的加购入口，首次加购场景专用（见 rules.md）。内部用 `Pressable`（原生 `<button>`）
 * 承担交互；背景用 `Squircle` 实现连续圆角图形，图标与购物车数量角标都是它的兄弟层（不嵌套在
 * `Squircle` 的裁切范围里），角标可以"跳出"背景边界，与 ddds 一致。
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
      <CartButtonBackground state={state} disabled={disabled} />
      <Icon name="Cart" size={spec.iconSize} className={['relative', iconColorClass].join(' ')} />
      {badge != null && <Badge type={badge.type ?? 'count'} size="small" count={badge.count} max={badge.max} showZero={badge.showZero} text={badge.text} className="absolute -top-3 -right-3" />}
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
