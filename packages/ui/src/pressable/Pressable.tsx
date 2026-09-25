import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { componentMarkers } from '../contract/index.js'
import { pressableContract } from './pressable.contract.js'

export interface PressableProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick' | 'disabled' | 'children' | 'className' | 'style'> {
  onPress?: () => void
  /** 禁用：不触发 onPress，且原生 disabled 属性会让它无法被 Tab 聚焦。默认 false */
  disabled?: boolean
  /** 无障碍名称；内容只有图标（没有可读文字）时必须传 */
  'aria-label'?: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

const markers = componentMarkers(pressableContract)

/**
 * 最小的可点击/可聚焦容器：内部就是原生 `<button type="button">`，样式完全空白，由调用方通过
 * `className`/`style` 决定（见 rules.md）。用来替换项目里过去常见的
 * `<span role="button" onClick={...}>`/`<div role="button" onClick={...}>`——那种写法鼠标点得到，
 * 但键盘 Tab 聚焦不到、Enter/Space 不会触发，原生 `<button>` 天生都有，不需要自己写按键处理。
 *
 * `...rest` 转发其余原生 `<button>` 属性，紧跟在 `markers`（Pressable 自己的观测标记）后面展开：
 * 当别的组件把 `Pressable` 当根元素用、通过 `{...componentMarkers(xxxContract)}` 传入自己的
 * `data-ddmc-component`/`data-ddmc-version` 时（如 `Cell` 整行可点击的场景），这里会用调用方传入的
 * 标记覆盖 `Pressable` 自己的默认值，最终渲染的是调用方组件自己的观测标记，不是 `Pressable` 的。
 * `type`/`disabled`/`onClick`/`aria-label`/`className`/`style` 都是 `Pressable` 自己控制的，
 * 排在 `rest` 后面展开，不会被意外覆盖。
 */
export function Pressable({ onPress, disabled = false, 'aria-label': ariaLabel, className, style, children, ...rest }: PressableProps) {
  return (
    <button
      {...markers}
      {...rest}
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onPress}
      aria-label={ariaLabel}
      className={className}
      style={style}
    >
      {children}
    </button>
  )
}

export interface OptionalPressableProps {
  /** 未提供时渲染视觉相同的不可交互元素（普通 `<span>`，不聚焦、没有点击语义），而不是一个按下去/
   * Tab 过去什么都不会发生的按钮（P1-R11：不允许出现"看起来能点、其实是空操作"的可聚焦控件，
   * 见 rules.md）。 */
  onPress?: () => void
  /** 内容只有图标（没有可读文字）时必须传；只在 `onPress` 存在、渲染成 `Pressable` 时生效——
   * 不可交互的 `<span>` 没有控件语义，不需要无障碍名称。 */
  'aria-label'?: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/**
 * `Pressable` 的可选版本：`onPress` 存在时就是一个真正的 `Pressable`（可聚焦、Enter/Space 可激活）；
 * `onPress` 缺席时渲染一个 `className`/`style`/子节点完全相同的 `<span>`——同样的视觉，但不是一个
 * 假装能交互、其实什么都不会发生的控件。用于"这个点击目标本来就是可选的"的场景（P1-R11 规则 a，
 * 见 rules.md），比如标题栏的返回按钮在没有可返回的目标时、加购栏的收藏图标在调用方没有接收藏逻辑时。
 */
export function OptionalPressable({ onPress, 'aria-label': ariaLabel, className, style, children }: OptionalPressableProps) {
  if (!onPress) {
    return (
      <span className={className} style={style}>
        {children}
      </span>
    )
  }
  return (
    <Pressable onPress={onPress} aria-label={ariaLabel} className={className} style={style}>
      {children}
    </Pressable>
  )
}
