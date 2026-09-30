import type { CSSProperties } from 'react'
import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { Squircle } from '../squircle/Squircle.js'
import { quantityControlMeta } from './quantity-control.meta.js'

export interface QuantityControlProps {
  /** 数量（受控）：传入后组件不再维护内部状态，展示与增减都以它为准，钳制到 [min, max] */
  value?: number
  /** 默认数量（非受控）：仅用于首次渲染的初始值，默认 1（与 min 的默认值一致） */
  defaultValue?: number
  /** 最小值，默认 1（ddds 购物车最少 1 件）；到达时减号禁用 */
  min?: number
  /** 最大值，默认 999（ddds「数量最多 +999」）；到达时加号变灰禁用 */
  max?: number
  /** 步长，默认 1（ddds 没有长按连加，每次仅 ±1） */
  step?: number
  /** 数量发生真实变化时触发（到达边界、禁用时不触发） */
  onChange?: (payload: { value: number }) => void
  /** 条目上下文（CONVENTIONS.md §5）：让减/加号的无障碍名称带上下文，如 itemLabel="有机鸡蛋" 时
   * 默认名称变成"减少有机鸡蛋数量"/"增加有机鸡蛋数量"；不传时默认名称是"减少"/"增加" */
  itemLabel?: string
  className?: string
}

const markers = componentMarkers(quantityControlMeta)

/** 纯色叠层：铺满父容器，用于给 Squircle 裁切后的形状画一个组件值颜色（Squircle 本身不支持
 * `style`），复用 cart-button 的同名技巧（见 cart-button/CartButton.tsx 的 ColorFill 注释）。 */
function ColorFill({ color }: { color: string }) {
  return <span aria-hidden className="absolute inset-0" style={{ backgroundColor: color }} />
}

/** 把值钳制到 [min, max] 区间；导出供单测直接验证边界数学（是否真的触发 onChange 由浏览器交互
 * 测试覆盖，见 test/quantity-control.test.tsx 顶部注释）。 */
export function clampQuantity(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * 购物车内已加购商品的数量调整控件，固定 69×22px（见 rules.md）。减号固定是白底绿描边（用
 * `circle-Minus` 图标自带的圆环代替描边，见 rules.md「决策」），到达 min 时禁用（不是变删除，
 * ddds 本身没有实现删除态，见 rules.md）；加号到达 max 时变灰禁用，图标始终是白色，与 ddds 一致。
 */
export function QuantityControl({ value, defaultValue, min = 1, max = 999, step = 1, onChange, itemLabel, className }: QuantityControlProps) {
  const [internal, setInternal] = useState(() => clampQuantity(defaultValue ?? min, min, max))
  const isControlled = value !== undefined
  const current = clampQuantity(isControlled ? value : internal, min, max)
  const atMin = current <= min
  const atMax = current >= max
  const decreaseLabel = itemLabel ? `减少${itemLabel}数量` : '减少'
  const increaseLabel = itemLabel ? `增加${itemLabel}数量` : '增加'

  function commit(next: number): void {
    const clamped = clampQuantity(next, min, max)
    if (clamped === current) return
    if (!isControlled) setInternal(clamped)
    onChange?.({ value: clamped })
  }

  const buttonSizeStyle: CSSProperties = { width: vars.quantityControl.buttonSize, height: vars.quantityControl.buttonSize }

  return (
    <div
      {...markers}
      className={['inline-flex items-center', className].filter(Boolean).join(' ')}
      style={{ width: vars.quantityControl.width, height: vars.quantityControl.buttonSize }}
    >
      <Pressable
        aria-disabled={atMin || undefined}
        onPress={() => commit(current - step)}
        aria-label={decreaseLabel}
        className="hit-area-min-s relative inline-flex shrink-0 items-center justify-center text-center"
        style={buttonSizeStyle}
      >
        <Squircle radius="full" className="absolute inset-0 bg-card" />
        <Icon name="circle-Minus" size={24} className={['relative', atMin ? 'icon-tertiary' : 'icon-brand'].join(' ')} />
      </Pressable>
      <span aria-live="polite" aria-atomic="true" className="type-header-14 text-primary flex-1 select-none text-center">
        {current}
      </span>
      <Pressable
        aria-disabled={atMax || undefined}
        onPress={() => commit(current + step)}
        aria-label={increaseLabel}
        className="hit-area-min-e relative inline-flex shrink-0 items-center justify-center text-center"
        style={buttonSizeStyle}
      >
        <Squircle radius="full" className={['absolute inset-0', atMax ? undefined : 'bg-brand'].filter(Boolean).join(' ')}>
          {atMax && <ColorFill color={vars.quantityControl.disabledFill} />}
        </Squircle>
        <Icon name="Pluses" size={12} className="icon-inverse relative" />
      </Pressable>
    </div>
  )
}
