import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { switchContract } from './switch.contract.js'

export type SwitchSize = 'large' | 'medium' | 'small'

export interface SwitchProps {
  /** 尺寸：large=大（56×32，默认），medium=中（48×24），small=小（32×16） */
  size?: SwitchSize
  /** 选中态（受控）：传入后组件不再维护内部状态；需配合 onChange 使用 */
  checked?: boolean
  /** 默认选中态（非受控）：仅用于首次渲染的初始值，默认 false */
  defaultChecked?: boolean
  /** 禁用：原生 disabled 属性，不触发 onChange，且无法被 Tab 聚焦（与 Button 处理 disabled 的方式一致） */
  disabled?: boolean
  onChange?: (payload: { checked: boolean }) => void
  /** 无障碍名称；必填——没有可见文案的开关本身没有名称，无名称的开关是可访问性缺陷 */
  'aria-label': string
  className?: string
}

interface SwitchSizeSpec {
  width: string
  height: string
  thumbSize: string
  thumbOffset: string
  translateX: string
}

// 数值出自旧仓库 src/components/开关/开关.tsx 的 sizeMap（大/中/小），见 rules.md 对照表；
// width 的「大/中」两档不在通用 dimension 阶梯里，登记为组件值（switch.width-large/width-medium），
// 其余（height/thumbSize/thumbOffset/translateX 的每一档）都复用通用尺寸阶梯 vars.size[...]。
const SIZE_SPEC: Record<SwitchSize, SwitchSizeSpec> = {
  large: { width: vars.switch.widthLarge, height: vars.size['32'], thumbSize: vars.size['24'], thumbOffset: vars.size['4'], translateX: vars.size['24'] },
  medium: { width: vars.switch.widthMedium, height: vars.size['24'], thumbSize: vars.size['20'], thumbOffset: vars.size['2'], translateX: vars.size['24'] },
  small: { width: vars.size['32'], height: vars.size['16'], thumbSize: vars.size['14'], thumbOffset: vars.size['1'], translateX: vars.size['16'] },
}

const markers = componentMarkers(switchContract)

/**
 * 开关类设置项：三种尺寸，`role="switch"` + `aria-checked`，Space/Enter 切换（原生 `<button>`
 * 自带，不需要自己接键盘事件，与 Pressable 同样的理由）。轨道背景色与滑块位移都用动效变量
 * （`motion.duration.normal`=200ms、`motion.easing.standard`）过渡，不写字面量时长/曲线；截图
 * 基准渲染的是过渡结束后的静止态，过渡本身不影响截图稳定性。
 */
export function Switch({ size = 'large', checked, defaultChecked = false, disabled = false, onChange, 'aria-label': ariaLabel, className }: SwitchProps) {
  const [internal, setInternal] = useState(defaultChecked)
  const isControlled = checked !== undefined
  const current = isControlled ? checked : internal
  const spec = SIZE_SPEC[size]

  function toggle(): void {
    const next = !current
    if (!isControlled) setInternal(next)
    onChange?.({ checked: next })
  }

  // fix round 1（P3-R11）：不能再手动拼 "ms" 后缀——vars.motion.duration.normal 是
  // "var(--motion-duration-normal)"，以前拼成 "var(--motion-duration-normal)ms" 不是合法的
  // CSS <time>（--motion-duration-normal 那时是不带单位的裸数字 200），过渡因此永远不生效。
  // 现在 --motion-duration-normal 本身就是 "200ms"（duration 类型，见 motion.json），直接引用
  // 变量即可，不需要、也不能再补单位后缀。
  const transition = `background-color ${vars.motion.duration.normal} ${vars.motion.easing.standard}, transform ${vars.motion.duration.normal} ${vars.motion.easing.standard}`

  return (
    <button
      {...markers}
      type="button"
      role="switch"
      aria-checked={current}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={disabled ? undefined : toggle}
      className={[
        'hit-area-min relative inline-flex shrink-0 items-center bg-transparent p-0',
        disabled && 'pointer-events-none cursor-not-allowed opacity-disabled',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ width: spec.width, height: spec.height }}
    >
      {/* 轨道 */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{ backgroundColor: current ? vars.color.brand.default : vars.switch.trackOff, transition }}
      />
      {/* 滑块 */}
      <span
        aria-hidden
        className="bg-card absolute top-1/2 rounded-full"
        style={{
          left: spec.thumbOffset,
          width: spec.thumbSize,
          height: spec.thumbSize,
          boxShadow: vars.switch.thumbShadow,
          transform: `translateY(-50%) translateX(${current ? spec.translateX : '0px'})`,
          transition,
        }}
      />
    </button>
  )
}
