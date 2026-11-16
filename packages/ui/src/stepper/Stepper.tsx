import type { CSSProperties } from 'react'
import { useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { stepperMeta } from './stepper.meta.js'
import './stepper.css'

export type StepperSize = 'large' | 'small' | 'compact'
export type StepperVariant = 'default' | 'shopping'

export interface StepperProps {
  /** default=通用数量输入；shopping=导购加购后及购物车内的统一数量调整 */
  variant?: StepperVariant
  /** 类型：large=大（自由浮动，间距充裕场景，默认），small=小（三格合一分段边框，紧凑列表/卡片内嵌）；仅 default 变体生效 */
  size?: StepperSize
  /** 数量（受控）：传入后组件不再维护内部状态 */
  value?: number
  /** 默认数量（非受控）：仅用于首次渲染的初始值，默认取 min（通常是 1） */
  defaultValue?: number
  /** 最小值，默认 1；到达时减号禁用（Figma「无法减少」状态） */
  min?: number
  /** 最大值，默认无上限（设计上没有上限依据）；传入后到达时加号禁用（Figma「无法增加」状态） */
  max?: number
  /** 步长，默认 1 */
  step?: number
  /** 禁用：加减都禁用（Figma「无法修改」状态，只读展示），与到达 min/max 的单侧禁用相互独立 */
  disabled?: boolean
  /** 数量发生真实变化时触发（到达边界、禁用时不触发） */
  onChange?: (payload: { value: number }) => void
  /** 条目上下文（CONVENTIONS.md §5）：让减/加号的无障碍名称带上下文，如 itemLabel="有机鸡蛋" 时
   * 默认名称变成"减少有机鸡蛋数量"/"增加有机鸡蛋数量"；不传时默认名称是"减少"/"增加" */
  itemLabel?: string
  className?: string
}

const markers = componentMarkers(stepperMeta)

/** 把值钳制到 [min, max] 区间，所有样式共用同一数量逻辑。 */
export function clampStepperValue(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function iconColorClass(disabled: boolean): string {
  return disabled ? 'icon-tertiary' : 'icon-primary'
}

/** 到达 min/max 边界时的减/加号改用 `aria-disabled` 而不是原生 `disabled`（fix round，CONVENTIONS.md
 * §4）：原生 `disabled` 会让聚焦在这个按钮上的键盘用户在数量恰好到达边界的那一刻被浏览器强制把焦点
 * 甩到 `document.body`（原生 `<button disabled>` 的标准行为），边界之后又想往回调的话还得重新 Tab
 * 一遍——体验上比"按钮还在原地、只是这次点击不生效"更差。整个控件的 `disabled`（Figma「无法修改」，
 * 只读展示）不属于这个问题：那种场景下两个按钮本来就该整体从 Tab 顺序里消失，因此仍然使用原生
 * `disabled`。`commit()` 内部已经会在钳制后与当前值相同时直接返回、不触发 `onChange`（见
 * `Stepper()`），所以边界态即使仍然可点击/可键盘激活，也不会产生任何可观察的副作用——`aria-disabled`
 * 只负责让辅助技术知道"当前不会有效果"，不需要额外拦截 onPress。 */
function boundaryAriaDisabled(disabled: boolean, atLimit: boolean): true | undefined {
  return !disabled && atLimit ? true : undefined
}

/** 大：自由浮动，[减号 20×20] gap-3 [数字框 46×26 r-6] gap-3 [加号 20×20]，按钮本身透明无边框。 */
function LargeStepper({
  current,
  disabled,
  atMin,
  atMax,
  decreaseLabel,
  increaseLabel,
  onDecrement,
  onIncrement,
  className,
}: {
  current: number
  disabled: boolean
  atMin: boolean
  atMax: boolean
  decreaseLabel: string
  increaseLabel: string
  onDecrement: () => void
  onIncrement: () => void
  className?: string
}) {
  return (
    <div {...markers} className={['inline-flex items-center gap-3', className].filter(Boolean).join(' ')}>
      <Pressable
        disabled={disabled}
        aria-disabled={boundaryAriaDisabled(disabled, atMin)}
        onPress={onDecrement}
        aria-label={decreaseLabel}
        className="hit-area-min relative inline-flex h-20 w-20 shrink-0 items-center justify-center"
      >
        <Icon name="Minuses" size={12} className={iconColorClass(disabled || atMin)} />
      </Pressable>
      <div
        className="inline-flex shrink-0 items-center justify-center rounded-6"
        style={{ width: vars.stepper.countBoxWidthLarge, height: vars.stepper.countBoxHeightLarge, backgroundColor: vars.stepper.boxBg }}
      >
        <span aria-live="polite" aria-atomic="true" className="type-header-14 text-primary select-none">
          {current}
        </span>
      </div>
      <Pressable
        disabled={disabled}
        aria-disabled={boundaryAriaDisabled(disabled, atMax)}
        onPress={onIncrement}
        aria-label={increaseLabel}
        className="hit-area-min relative inline-flex h-20 w-20 shrink-0 items-center justify-center"
      >
        <Icon name="Pluses" size={12} className={iconColorClass(disabled || atMax)} />
      </Pressable>
    </div>
  )
}

/** 小：三格合一分段边框，每格 0.5px 描边，相邻格用 -0.5px 负边距叠合边框避免出现双线
 * （`marginRight: -0.5` 技巧）；左右两格各自只圆一侧的角，中间格不圆角。 */
/** 浏览器原生选择态；不画假的光标和选择手柄。失焦或回车后提交有效整数。 */
function QuantityInput({current,onEdit,label}:{current:number;onEdit:(value:number)=>void;label:string}){
 const [draft,setDraft]=useState(String(current))
 return <input key={current} aria-label={label} inputMode="numeric" type="text" defaultValue={current} onFocus={event=>{setDraft(event.currentTarget.value);event.currentTarget.select()}} onChange={event=>setDraft(event.currentTarget.value)} onBlur={event=>{const value=event.currentTarget.value;if(/^\d+$/.test(value)&&Number.isSafeInteger(Number(value)))onEdit(Number(value));event.currentTarget.value=String(current)}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur();if(event.key==='Escape'){event.currentTarget.value=String(current);event.currentTarget.blur()}}} data-draft={draft} className="absolute left-0 top-1/2 -translate-y-1/2 text-center type-header-12 text-primary bg-transparent border-none p-0 min-w-0" style={{width:vars.size['32'],height:vars.size['44']}}/>
}

function SmallStepper({
  compact = false,
  onEdit,
  current,
  disabled,
  atMin,
  atMax,
  decreaseLabel,
  increaseLabel,
  onDecrement,
  onIncrement,
  className,
}: {
  compact?: boolean
  onEdit?: (value:number)=>void
  current: number
  disabled: boolean
  atMin: boolean
  atMax: boolean
  decreaseLabel: string
  increaseLabel: string
  onDecrement: () => void
  onIncrement: () => void
  className?: string
}) {
  const overlap: CSSProperties = { marginRight: compact ? 0 : `calc(${vars.size['0-5']} * -1)` }
  // 每格 0.5px 描边用内侧阴影画，不用 CSS border（接手整修 A）：Chromium 在 1 倍屏上把 0.5px 的 border 取整成 1px，而减号/加号的
  // hit-area-min-s/-e 的 ::before 容纳块是 padding box，钉死的那一侧会缩进 1px，上下探出去的热区在格子外沿缺 1px
  //（packages/ui/test/browser/outline-hit-area.test.tsx 量到）。相邻格仍用 -0.5px 负边距叠合，两格的阴影落在同一条 0.5px 上
  const cellBase: CSSProperties = {
    height: vars.stepper.cellHeightSmall,
    boxShadow: `inset 0 0 0 ${vars.size['0-5']} ${vars.stepper.cellBorder}`,
    boxSizing: 'border-box',
  }

  return (
    <div {...markers} className={['inline-flex items-center', className].filter(Boolean).join(' ')}>
      <Pressable
        disabled={disabled}
        aria-disabled={boundaryAriaDisabled(disabled, atMin)}
        onPress={onDecrement}
        aria-label={decreaseLabel}
        className="hit-area-min-s relative inline-flex text-center w-24 shrink-0 items-center justify-center rounded-l-12"
        style={{ ...cellBase, ...overlap }}
      >
        <Icon name="Minuses" size={12} className={iconColorClass(disabled || atMin)} />
      </Pressable>
      <div className={`relative inline-flex shrink-0 items-center justify-center ${compact?'':'px-10 py-2'}`} style={{ ...cellBase, ...overlap,width:compact?vars.size['32']:undefined }}>
        {compact&&onEdit&&!disabled?<QuantityInput key={current} current={current} onEdit={onEdit} label={increaseLabel.replace('增加','修改')}/>:<span aria-live="polite" aria-atomic="true" className={`${compact?'type-header-12':'type-header-14'} text-primary whitespace-nowrap select-none`}>{current}</span>}
      </div>
      <Pressable
        disabled={disabled}
        aria-disabled={boundaryAriaDisabled(disabled, atMax)}
        onPress={onIncrement}
        aria-label={increaseLabel}
        className="hit-area-min-e relative inline-flex text-center w-24 shrink-0 items-center justify-center rounded-r-12"
        style={cellBase}
      >
        <Icon name="Pluses" size={12} className={iconColorClass(disabled || atMax)} />
      </Pressable>
    </div>
  )
}

/** 导购链路：导购与购物车共用，按钮造型与中尺寸加购按钮保持一致。 */
function ShoppingStepper({ current, disabled, atMin, atMax, decreaseLabel, increaseLabel, onDecrement, onIncrement, className }: Parameters<typeof LargeStepper>[0]) {
  const buttonStyle: CSSProperties = { width: vars.cartButton.sizeMedium, height: vars.cartButton.sizeMedium }
  const minusColor = disabled || atMin ? vars.cartButton.disabledFill : vars.cartButton.fill
  return (
    <div {...markers} data-ddmc-stepper-variant="shopping" className={['inline-flex w-max items-center', className].filter(Boolean).join(' ')} style={{ minWidth: vars.stepper.shoppingMinWidth, height: vars.cartButton.sizeMedium }}>
      <Pressable disabled={disabled} aria-disabled={boundaryAriaDisabled(disabled, atMin)} onPress={onDecrement} aria-label={decreaseLabel} className="hit-area-min-s relative inline-flex text-center shrink-0 items-center justify-center text-center" style={{ ...buttonStyle, color: minusColor }}>
        <span aria-hidden className="ddmc-stepper-shopping-shape ddmc-stepper-shopping-outline" />
        <Icon name="Minuses" size={14} className="relative" />
      </Pressable>
      <span aria-live="polite" aria-atomic="true" className="flex-1 text-center type-header-14 text-primary whitespace-nowrap select-none" style={{ minWidth: `calc(${vars.stepper.shoppingMinWidth} - ${vars.cartButton.sizeMedium} - ${vars.cartButton.sizeMedium})` }}>{current}</span>
      <Pressable disabled={disabled} aria-disabled={boundaryAriaDisabled(disabled, atMax)} onPress={onIncrement} aria-label={increaseLabel} className="hit-area-min-e relative inline-flex text-center shrink-0 items-center justify-center text-center" style={{ ...buttonStyle, color: disabled || atMax ? vars.cartButton.disabledFill : vars.cartButton.fill }}>
        <span aria-hidden className="ddmc-stepper-shopping-shape" />
        <Icon name="Pluses" size={14} className="relative icon-inverse" />
      </Pressable>
    </div>
  )
}

/**
 * 通用、导购与购物车共用的数量步进器：大（自由浮动）/小（分段边框）两型，四态（默认/无法减少/无法增加/
 * 禁用，见 rules.md），
 * 这里补齐 value/min/max 的受控/非受控与钳制语义（裁决 3）。
 */
export function Stepper({ variant = 'default', size = 'large', value, defaultValue, min = 1, max = Infinity, step = 1, disabled = false, onChange, itemLabel, className }: StepperProps) {
  const [internal, setInternal] = useState(() => clampStepperValue(defaultValue ?? min, min, max))
  const isControlled = value !== undefined
  const current = clampStepperValue(isControlled ? value : internal, min, max)
  const atMin = current <= min
  const atMax = current >= max

  function commit(next: number): void {
    const clamped = clampStepperValue(next, min, max)
    if (clamped === current) return
    if (!isControlled) setInternal(clamped)
    onChange?.({ value: clamped })
  }

  const shared = {
    current,
    disabled,
    atMin,
    atMax,
    decreaseLabel: itemLabel ? `减少${itemLabel}数量` : '减少',
    increaseLabel: itemLabel ? `增加${itemLabel}数量` : '增加',
    onDecrement: () => commit(current - step),
    onIncrement: () => commit(current + step),
    className,
  }

  if (variant === 'shopping') return <ShoppingStepper {...shared} />
  return size === 'small'||size==='compact' ? <SmallStepper {...shared} compact={size==='compact'} onEdit={onChange?commit:undefined}/> : <LargeStepper {...shared} />
}
