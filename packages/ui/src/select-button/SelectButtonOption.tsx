import { vars } from '@ddmc-ds/tokens'
import { Icon } from '../icon/Icon.js'
import selectedDefault from './assets/default-selected.svg'
import { layers } from './layers.js'

export type SelectButtonOptionState = 'unselected' | 'selected' | 'disabled'
export type SelectButtonTheme = 'default' | 'green-card'

export interface SelectButtonOptionProps {
  /** 状态：unselected=未选中（默认）、selected=已选中、disabled=不可选（Figma「不可选」，如已售罄规格） */
  state?: SelectButtonOptionState
  /** 类型：default=默认绿色（默认），green-card=绿卡会员金色 */
  type?: SelectButtonTheme
  /** 点击/键盘激活时触发（CONVENTIONS.md §2：单一点击目标统一叫 onPress，原名 onClick） */
  onPress?: () => void
  /** 无障碍名称：这个裸圆点自己不带任何文字，脱离外部容器时没有名称——不传时是一个没有名称的
   * `radio`（可访问性缺陷）。第一个真实消费方 `Cell` 的「单选按钮」附件类型固定传整行的标题
   * （task-14-rulings.md 裁决 2「accessible name taken from the row title」），见 cell/rules.md。 */
  'aria-label'?: string
  /** 选择语义（接手 T7，复验收 §4 次要-6）：single=单选（默认，`role="radio"`，行为与以前完全相同）；multiple=多选
   * （`role="checkbox"`，如购物车商品勾选、全选）——有 `onPress` 时是可聚焦的 `<button type="button" role="checkbox">`，
   * 没有时是 `<span role="checkbox" aria-disabled="true">`（不进 Tab 顺序，P1-R11）。视觉不变。 */
  selectionMode?: 'single' | 'multiple'
  className?: string
}

interface MarkColors {
  selectedFill: string
  unselectedFill: string
  unselectedStroke: string
}

const MARK_COLORS: Record<SelectButtonTheme, MarkColors> = {
  default: {
    selectedFill: vars.color.brand.default,
    unselectedFill: vars.color.bg.card,
    unselectedStroke: vars.selectButton.unselectedStroke,
  },
  'green-card': {
    selectedFill: vars.selectButton.goldFill,
    unselectedFill: vars.selectButton.goldUnselectedFill,
    // 设计稿「绿卡」未选中态描边与选中态填充是同一个颜色，见 rules.md
    unselectedStroke: vars.selectButton.goldFill,
  },
}

/**
 * 纯视觉的圆点标记（ring + fill + 选中态对勾），不带任何交互语义（`aria-hidden`，没有 `<button>`
 * 包裹）——`SelectButtonOption`（独立复用的原子）与 `SelectButton`（选项组，见 SelectButton.tsx）
 * 各自套上自己的 `<button role="radio">` 语义来复用同一份视觉，避免嵌套 `<button>`（无效 HTML）。
 * 18×18px 固定尺寸：未选中/不可选的描边圆（r=8.25，描边 1.5）与选中
 * 态实心填充（r=9）外径都是 18px（8.25+0.75×2=9，直径 18），保留18px布局；默认绿色选中态直接复用库原稿24px整体SVG，其余状态保持原有实现。
 */
export function SelectButtonMark({ state, type }: { state: SelectButtonOptionState; type: SelectButtonTheme }) {
  const colors = MARK_COLORS[type]

  if (state === 'disabled') {
    return (
      <span
        aria-hidden
        className="inline-block h-18 w-18 shrink-0 rounded-full"
        style={{
          backgroundColor: vars.selectButton.disabledFill,
          borderWidth: vars.size['1-5'],
          borderStyle: 'solid',
          borderColor: vars.selectButton.disabledStroke,
          boxSizing: 'border-box',
        }}
      />
    )
  }

  if (state === 'selected' && type === 'default') {
    return <span aria-hidden className="relative inline-flex h-18 w-18 shrink-0">
      <img src={selectedDefault} alt="" className="pointer-events-none absolute max-w-none" style={layers.selected} />
    </span>
  }

  if (state === 'selected') {
    return (
      <span
        aria-hidden
        className="relative inline-flex h-18 w-18 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: colors.selectedFill }}
      >
        {/* 「Checks」是裸对勾图标（P3-R12），仅保留绿卡金色主题原有绘制（本次未改该主题），默认绿色选中态已复用原稿整体SVG */}
        <Icon name="Checks" size={12} className="icon-inverse" />
      </span>
    )
  }

  return (
    <span
      aria-hidden
      className="inline-block h-18 w-18 shrink-0 rounded-full"
      style={{
        backgroundColor: colors.unselectedFill,
        borderWidth: vars.size['1-5'],
        borderStyle: 'solid',
        borderColor: colors.unselectedStroke,
        boxSizing: 'border-box',
      }}
    />
  )
}

/**
 * 独立的选择按钮原子：24×24px 命中区域包裹 18px 圆点标记，默认 `role="radio"` + `aria-checked` 语义
 * （单选按钮的标准语义）。第一个真实消费方是 `Cell` 的
 * 「单选按钮」右侧类型（task-14-rulings.md 裁决 2；`cell/rules.md`「Cell 交互结构」），它把整行
 * 标题透传为这里的 `aria-label`——它不参与 `SelectButton`（选项组）内部的每行渲染：组内每一行的
 * 可聚焦元素是整行的 `<button role="radio">`（见 SelectButton.tsx），不能在其中再嵌套这个组件
 * 自己的 `<button>`（无效 HTML），因此组内部只复用上面的 `SelectButtonMark`，不复用这个组件本身。
 * 见 rules.md「组 API 决策」。
 */
export function SelectButtonOption({
  state = 'unselected',
  type = 'default',
  onPress,
  'aria-label': ariaLabel,
  selectionMode = 'single',
  className,
}: SelectButtonOptionProps) {
  const isDisabled = state === 'disabled'
  const classes = ['hit-area-min relative inline-flex h-24 w-24 shrink-0 items-center justify-center bg-transparent p-0', className].filter(Boolean).join(' ')
  if (selectionMode === 'multiple' && !onPress) {
    // 多选且没有回调：不可交互（P1-R11），但仍向读屏报出「复选框 + 是否选中」，aria-disabled 说明点不了
    return (
      <span role="checkbox" aria-checked={state === 'selected'} aria-disabled="true" aria-label={ariaLabel} className={classes}>
        <SelectButtonMark state={state} type={type} />
      </span>
    )
  }
  return (
    <button
      type="button"
      role={selectionMode === 'multiple' ? 'checkbox' : 'radio'}
      aria-checked={state === 'selected'}
      aria-label={ariaLabel}
      disabled={isDisabled}
      onClick={isDisabled ? undefined : () => onPress?.()}
      className={classes}
    >
      <SelectButtonMark state={state} type={type} />
    </button>
  )
}
