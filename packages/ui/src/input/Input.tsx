import type { ChangeEvent, CSSProperties } from 'react'
import { useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { touchTargetExpansion } from '../token-values.js'
import { inputContract } from './input.contract.js'

export type InputType = 'text' | 'search'

export interface InputProps {
  /** 类型：text=矩形样式（默认，参考 Figma「备注」屏），search=白色圆角胶囊样式（参考 ddds 搜索栏输入区） */
  type?: InputType
  /** 受控值：传入后组件不再维护内部状态，需配合 onChange 使用 */
  value?: string
  /** 非受控默认值：仅用于首次渲染的初始值；传入 value 后这个字段被忽略 */
  defaultValue?: string
  placeholder?: string
  /** 禁用：不触发 onChange、不显示清除按钮，且无法被 Tab 聚焦 */
  disabled?: boolean
  /** 转发为原生 maxlength 属性 */
  maxLength?: number
  onChange?: (payload: { value: string }) => void
  /** 无障碍名称；没有外部 <label htmlFor> 关联时必须传（见 rules.md） */
  'aria-label'?: string
  /** 供外部 <label htmlFor> 关联到这个输入框 */
  id?: string
  className?: string
}

const markers = componentMarkers(inputContract)

// type="search" 的圆角胶囊样式取自 ddds 搜索栏.tsx 第 25 行白色输入区（rounded-[16px]/bg-light-white，
// light.white 精确等于 color.bg.card），高度取该组件计算出的整行高度 32px（第 25/34 行：内边距
// py-2 + 最高的子元素"搜索"按钮 h-28）；本组件没有 AI 入口/扫码图标/搜索按钮（那些是更高层「搜索栏」
// 业务组件的组合职责，不属于通用 Input），水平内边距统一取该组件左侧内边距 pl-9（右侧 pr-2 是因为紧贴
// 搜索按钮，本组件没有这个按钮，两侧对称改用 9px，见 rules.md「决策：type=search 的取值」）。
// type="text" 的矩形样式没有 ddds 现成组件可搬运（ddds 没有 Input），取 Figma「备注」屏输入框
// （node 25720:189503/189511）的 9px 内边距（fig.xml 几何：占位文字 x=9,y=9，字数行右边距
// 354-(9+301+35)=9），背景/圆角取本仓库既有语义值（bg-page + rounded-6，与 Dialog 输入类结构切换前
// 的临时样式一致，无独立 Figma 取值，见 rules.md）。
const TYPE_CLASS: Record<InputType, string> = {
  text: 'rounded-6 bg-page px-9 py-9',
  search: 'rounded-16 bg-card px-9',
}

const CLEAR_ICON_SIZE = 16
const clearSlop = touchTargetExpansion(CLEAR_ICON_SIZE)
const clearHitStyle: CSSProperties = { padding: clearSlop, margin: -clearSlop }

/**
 * 单行文本输入：受控 `value`+`onChange`、非受控 `defaultValue`；`type="search"` 时视觉参考 ddds
 * 搜索栏白色圆角输入区，`type="text"`（默认）时视觉参考 Figma「备注」屏输入框（详细取值来源见
 * rules.md）。清除按钮（`circle-Close`）仅在有值且未禁用时出现，点击清空值、调用 `onChange('')`
 * 并把焦点还给输入框（task-13-rulings.md 13a 裁决 3）。原生 `<input>` 始终是 `type="text"`——
 * 不随本组件的 `type` prop 切到 HTML `type="search"`，避免 WebKit 原生的搜索清除按钮与本组件自己的
 * 清除按钮重复出现。
 */
export function Input({ type = 'text', value, defaultValue, placeholder, disabled = false, maxLength, onChange, 'aria-label': ariaLabel, id, className }: InputProps) {
  const [internal, setInternal] = useState(defaultValue ?? '')
  const isControlled = value !== undefined
  const current = isControlled ? value : internal
  const inputRef = useRef<HTMLInputElement>(null)

  function handleChange(e: ChangeEvent<HTMLInputElement>): void {
    const next = e.target.value
    if (!isControlled) setInternal(next)
    onChange?.({ value: next })
  }

  function handleClear(): void {
    if (!isControlled) setInternal('')
    onChange?.({ value: '' })
    inputRef.current?.focus()
  }

  const showClear = !disabled && current.length > 0

  return (
    <div
      {...markers}
      className={['flex items-center gap-6', TYPE_CLASS[type], disabled ? 'opacity-disabled' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={type === 'search' ? { height: vars.size['32'] } : undefined}
    >
      <input
        ref={inputRef}
        type="text"
        value={current}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        id={id}
        aria-label={ariaLabel}
        className="type-standard-14 text-primary placeholder:text-tertiary min-w-0 flex-1 border-none bg-transparent p-0 outline-none disabled:cursor-not-allowed"
      />
      {showClear && (
        <Pressable aria-label="清除" onPress={handleClear} className="icon-tertiary inline-flex shrink-0 items-center justify-center" style={clearHitStyle}>
          <Icon name="circle-Close" size={CLEAR_ICON_SIZE} />
        </Pressable>
      )}
    </div>
  )
}
