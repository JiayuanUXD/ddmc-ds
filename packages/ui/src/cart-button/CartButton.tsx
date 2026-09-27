import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Badge } from '../badge/Badge.js'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { Squircle } from '../squircle/Squircle.js'
import { cartButtonContract } from './cart-button.contract.js'

export type CartButtonSize = 'large' | 'medium' | 'small'
export type CartButtonState = 'default' | 'out-of-stock' | 'disabled'

export interface CartButtonProps {
  /** 尺寸：large=26px（大尺寸商品卡片，默认）、medium=22px（中尺寸商品卡片）、small=18px（小尺寸/紧凑列表） */
  size?: CartButtonSize
  /** 按钮状态：default=默认可购买（默认）、out-of-stock=缺货加购（点击订阅到货提醒）、disabled=不可选中 */
  state?: CartButtonState
  /** 购物车数量角标；0 或不传都不显示，大于 99 显示 "99+" */
  badge?: number
  /** 黑夜模式：深色场景下叠加半透明白色层，提升图标可见度。默认 false */
  night?: boolean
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
  disabled: '加入购物车',
}

const ICON_COLOR_CLASS: Record<CartButtonState, string> = {
  default: 'icon-inverse',
  'out-of-stock': 'icon-secondary',
  disabled: 'icon-inverse',
}

const markers = componentMarkers(cartButtonContract)

/** 纯色叠层：铺满父容器（需要父级是 Squircle 或已被 Squircle 裁切的容器），用于 Squircle 自身不支持
 * `style` prop 时，把一个只有工具类里没有的颜色（组件值）画成裁切后的形状。 */
function ColorFill({ color }: { color: string }) {
  return <span aria-hidden className="absolute inset-0" style={{ backgroundColor: color }} />
}

function NightOverlay() {
  return <span aria-hidden className="absolute inset-0" style={{ backgroundColor: vars.cartButton.nightOverlay }} />
}

/** 背景形状层：默认/不可选中是单层 Squircle 实心填充；缺货加购是"外层描边色 + 内层白色"两层同心
 * Squircle（都退化为正圆，见 squircle/rules.md 的 radius="full"），模拟 ddds 的 0.5px 描边——
 * Squircle 组件本身不暴露 border/stroke，用两层同色块叠出一个视觉上的圆环。 */
function CartButtonBackground({ state, night }: { state: CartButtonState; night: boolean }) {
  if (state === 'out-of-stock') {
    return (
      <Squircle radius="full" className="absolute inset-0">
        <ColorFill color={vars.cartButton.oosStroke} />
        <div className="absolute" style={{ inset: vars.size['0-5'] }}>
          <Squircle radius="full" className="h-full w-full bg-card">
            {night && <NightOverlay />}
          </Squircle>
        </div>
      </Squircle>
    )
  }

  return (
    <Squircle radius="full" className={['absolute inset-0', state === 'default' ? 'bg-brand' : undefined].filter(Boolean).join(' ')}>
      {state === 'disabled' && <ColorFill color={vars.cartButton.disabledFill} />}
      {night && <NightOverlay />}
    </Squircle>
  )
}

/**
 * 商品卡片右下角的加购入口，首次加购场景专用（见 rules.md）。内部用 `Pressable`（原生 `<button>`）
 * 承担交互；背景用 `Squircle` 实现连续圆角图形，图标与购物车数量角标都是它的兄弟层（不嵌套在
 * `Squircle` 的裁切范围里），角标可以"跳出"背景边界，与 ddds 一致。
 */
export function CartButton({
  size = 'large',
  state = 'default',
  badge,
  night = false,
  onPress,
  'aria-label': ariaLabelProp,
  className,
}: CartButtonProps): ReactNode {
  const spec = SIZE_SPEC[size]
  const disabled = state === 'disabled'
  const ariaLabel = ariaLabelProp ?? DEFAULT_ARIA_LABEL[state]
  const sizeStyle: CSSProperties = { width: spec.sizeVar, height: spec.sizeVar }

  return (
    <Pressable
      {...markers}
      disabled={disabled}
      onPress={onPress}
      aria-label={ariaLabel}
      className={['relative inline-flex shrink-0 items-center justify-center', className].filter(Boolean).join(' ')}
      style={sizeStyle}
    >
      <CartButtonBackground state={state} night={night} />
      <Icon name="Cart" size={spec.iconSize} className={['relative', ICON_COLOR_CLASS[state]].join(' ')} />
      {badge != null && badge > 0 && <Badge type="count" size="small" count={badge} className="absolute -top-3 -right-3" />}
    </Pressable>
  )
}
