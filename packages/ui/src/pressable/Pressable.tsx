import type { CSSProperties, ReactNode } from 'react'
import { componentMarkers } from '../contract/index.js'
import { pressableContract } from './pressable.contract.js'

export interface PressableProps {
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
 */
export function Pressable({ onPress, disabled = false, 'aria-label': ariaLabel, className, style, children }: PressableProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onPress}
      aria-label={ariaLabel}
      {...markers}
      className={className}
      style={style}
    >
      {children}
    </button>
  )
}
