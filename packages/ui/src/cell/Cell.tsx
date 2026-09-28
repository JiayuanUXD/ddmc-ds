import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Button } from '../button/Button.js'
import { Pressable } from '../pressable/Pressable.js'
import { SelectButtonOption } from '../select-button/SelectButtonOption.js'
import type { SelectButtonOptionState, SelectButtonTheme } from '../select-button/SelectButtonOption.js'
import { Switch } from '../switch/Switch.js'
import { cellContract } from './cell.contract.js'

export type CellTrailing = 'default' | 'button' | 'switch' | 'select-button'

export interface CellProps {
  /** 显示头像（左侧） */
  avatar?: boolean
  /** 头像图片；不传时显示占位背景 */
  avatarSrc?: string
  /** 主标题 */
  title: string
  /** 主标题后的信息图标 */
  infoIcon?: boolean
  /** 副标题，与主标题同行展示 */
  subtitle?: string
  /** 说明文案，独立一行展示 */
  description?: string
  /** 右侧类型：default=文字+箭头，button=按钮，switch=开关，select-button=单选按钮。默认 default */
  trailing?: CellTrailing
  /** 右副信息（仅 trailing=default） */
  trailingText?: string
  /** 右标题（仅 trailing=default） */
  trailingTitle?: string
  /** 右说明文案（仅 trailing=default） */
  trailingDescription?: string
  /** 是否显示右侧箭头（仅 trailing=default），默认 true */
  showArrow?: boolean
  /** 按钮文案（仅 trailing=button） */
  buttonText?: string
  onButtonPress?: () => void
  /** 开关选中态（仅 trailing=switch，受控），默认 false */
  switchChecked?: boolean
  onSwitchChange?: (payload: { checked: boolean }) => void
  /** 单选按钮状态（仅 trailing=select-button），默认 unselected */
  radioState?: SelectButtonOptionState
  /** 单选按钮类型（仅 trailing=select-button），默认 default */
  radioTheme?: SelectButtonTheme
  onRadioPress?: () => void
  onPress?: () => void
  className?: string
}

const dividerStyle: CSSProperties = { borderBottomWidth: vars.size['0-5'] }

const markers = componentMarkers(cellContract)

/**
 * 通用列表行：地址列表、订单条目、设置项等场景的一行（见 rules.md）。
 *
 * 交互结构（task-14-rulings.md 裁决 1，重做自 P1-R11 的"整行 div + 嵌套 Button"折中）：任何时候
 * 这一行里只有一个元素是可交互的——
 * - `trailing="switch"`/`"select-button"` 时，开关/单选点自己就是整行唯一的交互元素（裁决 2），
 *   整行永远保持普通 `div`，不受 `onPress` 影响（即使调用方同时传了 `onPress` 也不会让整行变成
 *   `Pressable`：让值控件失去可操作性比"多一个不会生效的 onPress"更糟）。
 * - 其余情况下（`trailing` 是 `default`/`button`）`onPress` 存在就让整行变成 `Pressable`；
 *   `trailing="button"` 也不例外——见下面 `renderTrailing` 对 `button` 分支的说明，这种组合下
 *   尾部按钮永远不会是一个真正的嵌套 `<button>`，因此整行可以放心地变成 `Pressable`。
 */
export function Cell({
  avatar = false,
  avatarSrc,
  title,
  infoIcon = false,
  subtitle,
  description,
  trailing = 'default',
  trailingText,
  trailingTitle,
  trailingDescription,
  showArrow = true,
  buttonText,
  onButtonPress,
  switchChecked = false,
  onSwitchChange,
  radioState = 'unselected',
  radioTheme = 'default',
  onRadioPress,
  onPress,
  className,
}: CellProps) {
  const hasTrailingInfo = trailingText != null || trailingTitle != null || trailingDescription != null
  const rowClassName = ['flex items-center justify-between gap-6 border-b border-default bg-card px-9 py-12', className].filter(Boolean).join(' ')

  function renderTrailing(): ReactNode {
    if (trailing === 'button') {
      // ddds Cell.tsx:60-66「按钮」分支：<按钮 尺寸="Medium" 类型="Primary">。这里直接复用 Button
      // 在没有 onPress 时自动降级为不可聚焦 <span>（视觉不变）的既有逻辑（button/Button.tsx，
      // P1-R11(a)），不用自己重新实现一遍"没有回调就不可交互"——
      // - 整行有 onPress 时，把这里的 onPress 强制置空：按钮永远只是视觉标签，绝不会是一个嵌套的
      //   真 <button>（原生 <button> 不能嵌套 <button>，无效 HTML），哪怕调用方同时传了
      //   onButtonPress 也一样，因为这个组合下整行 Pressable 已经是唯一的交互目标（裁决 1）。
      // - 整行没有 onPress 时，才把 onButtonPress 真正接上，这时按钮是整行唯一的交互元素。
      return (
        <Button size="medium" onPress={onPress != null ? undefined : onButtonPress}>
          {buttonText}
        </Button>
      )
    }
    if (trailing === 'switch') {
      // ddds Cell.tsx:67-73「开关」分支固定用「中」尺寸：<开关 尺寸="中" active={开关Active}
      // onChange={on开关Change} />。无障碍名称取整行标题（裁决 2「an accessible name taken from
      // the row title」）——这一行本身没有独立的通用 icon/文字字段可以复用，开关是唯一的交互元素。
      return <Switch size="medium" checked={switchChecked} onChange={onSwitchChange} aria-label={title} />
    }
    if (trailing === 'select-button') {
      // ddds Cell.tsx:74-80「单选按钮」分支：<选择按钮 状态={单选状态} 类型={单选类型} />，默认值
      // 分别是 Cell.tsx:53「未选中」、Cell.tsx:54「默认」。无障碍名称同样取整行标题——SelectButtonOption
      // 自己不带任何文字，脱离外部容器时没有名称（select-button/SelectButtonOption.tsx）。
      return <SelectButtonOption state={radioState} type={radioTheme} onPress={onRadioPress} aria-label={title} />
    }
    return (
      <div className="flex shrink-0 items-center gap-3">
        {hasTrailingInfo && (
          <div className="flex flex-col items-end gap-6">
            {(trailingText != null || trailingTitle != null) && (
              <div className="flex items-center gap-3">
                {trailingText != null && <span className="type-standard-12 text-secondary">{trailingText}</span>}
                {trailingTitle != null && <span className="type-standard-12 whitespace-nowrap text-primary">{trailingTitle}</span>}
              </div>
            )}
            {trailingDescription != null && <span className="type-standard-12 whitespace-nowrap text-secondary">{trailingDescription}</span>}
          </div>
        )}
        {showArrow && <Icon name="Right 2" size={16} className="text-disabled" />}
      </div>
    )
  }

  const content = (
    <>
      <div className="flex shrink-0 items-center gap-6">
        {avatar &&
          (avatarSrc ? (
            <img src={avatarSrc} alt="" className="size-24 shrink-0 rounded-full object-cover" />
          ) : (
            <div className="size-24 shrink-0 rounded-full" style={{ background: vars.cell.avatarPlaceholderBg }} />
          ))}
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <span className="type-standard-14 text-primary">{title}</span>
            {infoIcon && <Icon name="Info circle" size={16} className="text-disabled" />}
            {subtitle != null && <span className="type-standard-12 whitespace-nowrap text-secondary">{subtitle}</span>}
          </div>
          {description != null && <span className="type-standard-12 text-secondary">{description}</span>}
        </div>
      </div>

      {renderTrailing()}
    </>
  )

  // 整行是否做成 Pressable：trailing 是 switch/select-button 时永远不是（那个控件自己就是整行唯一
  // 的交互元素，裁决 2）；其余情况下 onPress 存在就是——包含 trailing==="button"，因为上面
  // renderTrailing 已经保证这种组合下尾部按钮绝不会是一个真正的嵌套 <button>，不会违反"一行只有
  // 一个可交互元素"（裁决 1）。
  const rowIsPressable = onPress != null && trailing !== 'switch' && trailing !== 'select-button'
  // PARK-4（final-review.md）：trailing 是 switch/select-button 时，整行改成 <label> 包裹——
  // <Switch>/<SelectButtonOption> 内部渲染的 <button> 都是 HTML "labelable" 元素，浏览器原生支持
  // "点击 <label> 内任意位置（不止是控件本身）会把点击转发给它包裹的那一个可聚焦控件"，不需要任何
  // JS 事件处理。整行因此成为点击目标，同时唯一可聚焦元素仍然是控件自己（<label> 本身不可聚焦，
  // 不会出现"一行两个可交互目标"），与裁决 2「the row is the click target, the control stays the
  // only focusable element」逐字对应。无障碍名称沿用 Cell 已有的 aria-label={title} 传递方式
  // （见 renderTrailing 的 switch/select-button 分支）——<label> 原生的"用内容文本算名称"机制会把
  // 副标题/说明文案等整行文本都拼进来，比 title 更宽泛；这里选择保留精确等于 title 的显式
  // aria-label（可点击范围扩大是 <label> 带来的，与无障碍名称的计算方式各自独立，不需要绑在一起
  // 变化）。
  const isValueRow = trailing === 'switch' || trailing === 'select-button'

  if (rowIsPressable) {
    return (
      <Pressable {...markers} onPress={onPress} className={`${rowClassName} w-full text-left`} style={dividerStyle}>
        {content}
      </Pressable>
    )
  }

  if (isValueRow) {
    return (
      <label {...markers} className={rowClassName} style={dividerStyle}>
        {content}
      </label>
    )
  }

  return (
    <div {...markers} className={rowClassName} style={dividerStyle}>
      {content}
    </div>
  )
}
