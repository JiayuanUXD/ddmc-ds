import type { CSSProperties } from 'react'
import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { stepperContract } from './stepper.contract.js'

export type StepperSize = 'large' | 'small'

export interface StepperProps {
  /** 类型：large=大（自由浮动，间距充裕场景，默认），small=小（三格合一分段边框，紧凑列表/卡片内嵌） */
  size?: StepperSize
  /** 数量（受控）：传入后组件不再维护内部状态 */
  value?: number
  /** 默认数量（非受控）：仅用于首次渲染的初始值，默认取 min（通常是 1） */
  defaultValue?: number
  /** 最小值，默认 1；到达时减号禁用（ddds「无法减少」状态） */
  min?: number
  /** 最大值，默认无上限（ddds 没有内置上限依据）；传入后到达时加号禁用（ddds「无法增加」状态） */
  max?: number
  /** 步长，默认 1 */
  step?: number
  /** 禁用：加减都禁用（ddds「无法修改」状态，只读展示），与到达 min/max 的单侧禁用相互独立 */
  disabled?: boolean
  /** 数量发生真实变化时触发（到达边界、禁用时不触发） */
  onChange?: (value: number) => void
  className?: string
}

const markers = componentMarkers(stepperContract)

/** 把值钳制到 [min, max] 区间；导出供单测直接验证边界数学。与 quantity-control 的 clampQuantity
 * 逻辑相同但分别导出——两个组件目录相互独立，不为这一行数学建一个新的跨组件共享模块（见 rules.md）。 */
export function clampStepperValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function iconColorClass(disabled: boolean): string {
  return disabled ? 'icon-tertiary' : 'icon-primary'
}

/** 大：自由浮动，[减号 20×20] gap-3 [数字框 46×26 r-6] gap-3 [加号 20×20]，按钮本身透明无边框。 */
function LargeStepper({
  current,
  minusDisabled,
  plusDisabled,
  onDecrement,
  onIncrement,
  className,
}: {
  current: number
  minusDisabled: boolean
  plusDisabled: boolean
  onDecrement: () => void
  onIncrement: () => void
  className?: string
}) {
  return (
    <div {...markers} className={['inline-flex items-center gap-3', className].filter(Boolean).join(' ')}>
      <Pressable disabled={minusDisabled} onPress={onDecrement} aria-label="减少" className="inline-flex h-20 w-20 shrink-0 items-center justify-center">
        <Icon name="Minuses" size={12} className={iconColorClass(minusDisabled)} />
      </Pressable>
      <div
        className="inline-flex shrink-0 items-center justify-center rounded-6"
        style={{ width: vars.stepper.countBoxWidthLarge, height: vars.stepper.countBoxHeightLarge, backgroundColor: vars.stepper.boxBg }}
      >
        <span aria-live="polite" aria-atomic="true" className="type-header-14 text-primary select-none">
          {current}
        </span>
      </div>
      <Pressable disabled={plusDisabled} onPress={onIncrement} aria-label="增加" className="inline-flex h-20 w-20 shrink-0 items-center justify-center">
        <Icon name="Pluses" size={12} className={iconColorClass(plusDisabled)} />
      </Pressable>
    </div>
  )
}

/** 小：三格合一分段边框，每格 0.5px 描边，相邻格用 -0.5px 负边距叠合边框避免出现双线（ddds 的
 * `marginRight: -0.5` 技巧）；左右两格各自只圆一侧的角，中间格不圆角。 */
function SmallStepper({
  current,
  minusDisabled,
  plusDisabled,
  onDecrement,
  onIncrement,
  className,
}: {
  current: number
  minusDisabled: boolean
  plusDisabled: boolean
  onDecrement: () => void
  onIncrement: () => void
  className?: string
}) {
  const overlap: CSSProperties = { marginRight: `calc(${vars.size['0-5']} * -1)` }
  const cellBase: CSSProperties = {
    height: vars.stepper.cellHeightSmall,
    borderWidth: vars.size['0-5'],
    borderStyle: 'solid',
    borderColor: vars.stepper.cellBorder,
    boxSizing: 'border-box',
  }

  return (
    <div {...markers} className={['inline-flex items-center', className].filter(Boolean).join(' ')}>
      <Pressable
        disabled={minusDisabled}
        onPress={onDecrement}
        aria-label="减少"
        className="inline-flex w-24 shrink-0 items-center justify-center rounded-l-12"
        style={{ ...cellBase, ...overlap }}
      >
        <Icon name="Minuses" size={12} className={iconColorClass(minusDisabled)} />
      </Pressable>
      <div className="inline-flex shrink-0 items-center justify-center px-10 py-2" style={{ ...cellBase, ...overlap }}>
        <span aria-live="polite" aria-atomic="true" className="type-header-14 text-primary whitespace-nowrap select-none">
          {current}
        </span>
      </div>
      <Pressable
        disabled={plusDisabled}
        onPress={onIncrement}
        aria-label="增加"
        className="inline-flex w-24 shrink-0 items-center justify-center rounded-r-12"
        style={cellBase}
      >
        <Icon name="Pluses" size={12} className={iconColorClass(plusDisabled)} />
      </Pressable>
    </div>
  )
}

/**
 * 独立于购物车的通用数量输入：大（自由浮动）/小（分段边框）两型，四态（默认/无法减少/无法增加/
 * 禁用，见 rules.md）。ddds 本身没有内置 value/min/max（由外部状态驱动，见 步进器 rules.md），
 * 这里补齐受控/非受控与钳制语义（裁决 3）。
 */
export function Stepper({ size = 'large', value, defaultValue, min = 1, max = Infinity, step = 1, disabled = false, onChange, className }: StepperProps) {
  const [internal, setInternal] = useState(() => clampStepperValue(defaultValue ?? min, min, max))
  const isControlled = value !== undefined
  const current = clampStepperValue(isControlled ? value : internal, min, max)
  const minusDisabled = disabled || current <= min
  const plusDisabled = disabled || current >= max

  function commit(next: number): void {
    const clamped = clampStepperValue(next, min, max)
    if (clamped === current) return
    if (!isControlled) setInternal(clamped)
    onChange?.(clamped)
  }

  const shared = {
    current,
    minusDisabled,
    plusDisabled,
    onDecrement: () => commit(current - step),
    onIncrement: () => commit(current + step),
    className,
  }

  return size === 'small' ? <SmallStepper {...shared} /> : <LargeStepper {...shared} />
}
