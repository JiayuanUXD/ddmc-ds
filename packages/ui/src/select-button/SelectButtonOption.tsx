import { vars } from '@ddmc-ds/tokens'
import { Icon } from '../icon/Icon.js'

export type SelectButtonOptionState = 'unselected' | 'selected' | 'disabled'
export type SelectButtonTheme = 'default' | 'green-card'

export interface SelectButtonOptionProps {
  /** 状态：unselected=未选中（默认）、selected=已选中、disabled=不可选（ddds「不可选」，如已售罄规格） */
  state?: SelectButtonOptionState
  /** 类型：default=默认绿色（默认），green-card=绿卡会员金色 */
  type?: SelectButtonTheme
  onClick?: () => void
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
    // ddds 的 colorMap「绿卡」未选中态描边与选中态填充是同一个变量（GOLD_FILL），见 rules.md
    unselectedStroke: vars.selectButton.goldFill,
  },
}

/**
 * 纯视觉的圆点标记（ring + fill + 选中态对勾），不带任何交互语义（`aria-hidden`，没有 `<button>`
 * 包裹）——`SelectButtonOption`（独立复用的原子）与 `SelectButton`（选项组，见 SelectButton.tsx）
 * 各自套上自己的 `<button role="radio">` 语义来复用同一份视觉，避免嵌套 `<button>`（无效 HTML）。
 * 18×18px 固定尺寸：旧仓库 选择按钮.tsx 的未选中/不可选描边路径（r=8.25, strokeWidth=1.5）与选中
 * 态实心填充（r=9）外径都是 18px（8.25+0.75×2=9，直径 18），三态统一用 border-box 圆形 div 复刻，
 * 不用原始 SVG（见 rules.md「决策」）。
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

  if (state === 'selected') {
    return (
      <span
        aria-hidden
        className="relative inline-flex h-18 w-18 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: colors.selectedFill }}
      >
        {/* 「Check 2」自带一圈圆形描边（图标库没有裸对勾资产，见 rules.md「决策」），改成
            icon-inverse（白色）后这圈描边与实心填充融合成一圈不明显的内嵌白环，比换成其它候选图标
            （方形描边/更大尺寸）更接近 ddds 干净的实心圆+白色对勾观感 */}
        <Icon name="Check 2" size={12} className="icon-inverse" />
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
 * 独立的选择按钮原子：24×24px 命中区域包裹 18px 圆点标记，`role="radio"` + `aria-checked` 语义与
 * 旧仓库 1:1（选择按钮.tsx 第 72-74 行本身就无条件带这两个属性）。当前没有页面直接用到（`Cell`
 * 的「单选按钮」附件类型仍在等待迁移，见 cell/rules.md「决策」），保留导出供以后复用——它不参与
 * `SelectButton`（选项组）内部的每行渲染：组内每一行的可聚焦元素是整行的 `<button role="radio">`
 * （见 SelectButton.tsx），不能在其中再嵌套这个组件自己的 `<button>`（无效 HTML），因此组内部只
 * 复用上面的 `SelectButtonMark`，不复用这个组件本身。见 rules.md「组 API 决策」。
 */
export function SelectButtonOption({ state = 'unselected', type = 'default', onClick, className }: SelectButtonOptionProps) {
  const isDisabled = state === 'disabled'
  return (
    <button
      type="button"
      role="radio"
      aria-checked={state === 'selected'}
      disabled={isDisabled}
      onClick={isDisabled ? undefined : onClick}
      className={['relative inline-flex h-24 w-24 shrink-0 items-center justify-center bg-transparent p-0', className].filter(Boolean).join(' ')}
    >
      <SelectButtonMark state={state} type={type} />
    </button>
  )
}
