import type { CSSProperties, ReactNode } from 'react'
import { cloneElement, isValidElement } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import type { IconProps } from '../icon/Icon.js'
import { buttonMeta } from './button.meta.js'

export type ButtonVariant = 'primary' | 'secondary' | 'neutral'
export type ButtonSize = 'xlarge' | 'large' | 'medium' | 'small'

export interface ButtonProps {
  /** 类型：primary=绿色渐变主操作，secondary=绿描边次操作，neutral=灰描边次操作。默认 primary */
  variant?: ButtonVariant
  /** 尺寸：XLarge(42)/Large(30)/Medium(24)/Small(20)。默认 large */
  size?: ButtonSize
  /** 撑满父容器宽度（底部固定操作栏用）。默认 false（内容宽度） */
  fullWidth?: boolean
  /** 左侧图标，必须传 <Icon> 元素；渲染时会按 size 自动改写图标尺寸 */
  iconLeft?: ReactNode
  /** 右侧图标，必须传 <Icon> 元素；渲染时会按 size 自动改写图标尺寸 */
  iconRight?: ReactNode
  /** 禁用：置灰且不触发 onPress */
  disabled?: boolean
  onPress?: () => void
  /** 无障碍名称；纯图标按钮（没有文案子节点）时必须传，供屏幕阅读器朗读 */
  'aria-label'?: string
  children?: ReactNode
  className?: string
}

interface SizeSpec {
  wrapClass: string
  textClass?: string
  textStyle?: CSSProperties
  iconSize: 12 | 16
}

const SIZE_SPEC: Record<ButtonSize, SizeSpec> = {
  xlarge: { wrapClass: 'h-42 gap-6 px-24 py-12', textClass: 'type-header-16', iconSize: 16 },
  large: { wrapClass: 'h-30 gap-3 px-12 py-6', textClass: 'type-header-14', iconSize: 16 },
  // 12px/字重 medium 的组合没有现成的 type-* 工具类，登记为组件值 button.label-md（见 packages/tokens/src/component/button.json）
  medium: { wrapClass: 'h-24 gap-3 px-9 py-5', textStyle: { font: vars.button.labelMd }, iconSize: 12 },
  small: { wrapClass: 'h-20 px-9 py-4', textClass: 'type-standard-10', iconSize: 12 },
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'text-inverse',
  secondary: 'bg-transparent text-brand',
  neutral: 'bg-transparent text-primary',
}

const markers = componentMarkers(buttonMeta)

function withIconSize(icon: ReactNode, size: 12 | 16): ReactNode {
  if (!isValidElement<IconProps>(icon)) return icon
  return cloneElement(icon, { size })
}

/**
 * 通用按钮：内部用原生 `<button>` 实现（允许），对外只暴露 `onPress`。
 * 类型为 primary/secondary/neutral，无 danger 型；无 loading 态，"提交中" 由调用方 disabled + 改文案实现（见 rules.md）。
 */
export function Button({
  variant = 'primary',
  size = 'large',
  fullWidth = false,
  iconLeft,
  iconRight,
  disabled = false,
  onPress,
  'aria-label': ariaLabel,
  children,
  className,
}: ButtonProps) {
  const spec = SIZE_SPEC[size]
  const style: CSSProperties = {}
  if (variant === 'primary') style.backgroundImage = vars.gradient.brand
  // secondary 的 0.5px 绿描边用内侧阴影画，不用 CSS border（接手整修 A，同订单楼层 order-button.tsx 的做法）：Chromium 在 1 倍屏上把
  // 0.5px 的 border 取整成 1px，而 hit-area-min 的 ::before 容纳块是 padding box，按钮宽于 44 时上下探出去的热区左右各缺 1px
  //（packages/ui/test/browser/outline-hit-area.test.tsx 量到）。内侧阴影不占盒子，描边位置与粗细在 2 倍屏上与原来相同
  if (variant === 'neutral') style.boxShadow = `inset 0 0 0 ${vars.size['0-5']} ${vars.button.neutralBorder}`
  if (variant === 'secondary') style.boxShadow = `inset 0 0 0 ${vars.size['0-5']} ${vars.color.brand.default}`

  const wrapClassName = [
    'relative hit-area-min inline-flex items-center justify-center rounded-full whitespace-nowrap select-none text-center',
    spec.wrapClass,
    VARIANT_CLASS[variant],
    fullWidth && 'w-full',
    disabled && 'pointer-events-none cursor-not-allowed opacity-disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {iconLeft != null && withIconSize(iconLeft, spec.iconSize)}
      {children != null && (
        <span className={spec.textClass} style={spec.textStyle}>
          {children}
        </span>
      )}
      {iconRight != null && withIconSize(iconRight, spec.iconSize)}
    </>
  )

  // P1-R11(a)：onPress 缺席且非 disabled 时，不渲染一个 onClick={undefined} 的按钮——那样鼠标点没
  // 反应，键盘 Tab 还能聚焦到它、Enter/Space 按下去也没反应，对键盘/屏幕阅读器用户来说是一个
  // "存在但失灵"的控件，比完全不是控件更让人困惑（见 pressable/rules.md 的 P1-R11 与
  // OptionalPressable）。改为渲染一个 className/style 完全相同、但没有 button 语义的 <span>：
  // 同样的视觉（同一个 wrapClassName/style），只是不可聚焦、不进 Tab 顺序。disabled 不受这条规则
  // 影响——disabled 表达的是"这个操作暂时不可用"而不是"这个操作从不存在"，始终保留原生
  // disabled button（即使调用方这次没传 onPress）。aria-label 不转发到这个分支：<span> 没有控件
  // 语义，无障碍名称没有意义（与 OptionalPressable 的约定一致）。
  if (!disabled && !onPress) {
    return (
      <span {...markers} className={wrapClassName} style={style}>
        {content}
      </span>
    )
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : () => onPress?.()}
      aria-label={ariaLabel}
      {...markers}
      className={wrapClassName}
      style={style}
    >
      {content}
    </button>
  )
}
