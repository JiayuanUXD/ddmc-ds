import type { ReactNode, ChangeEvent } from 'react'
import { useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { Pressable } from '../pressable/Pressable.js'
import { inputMeta } from './input.meta.js'

export type InputType = 'text' | 'search'

export interface InputProps {
  /** 类型：text=矩形样式（默认，参考 Figma「备注」屏），search=白色圆角胶囊样式（参考「搜索栏」输入区） */
  type?: InputType
  /** 受控值：传入后组件不再维护内部状态，需配合 onChange 使用 */
  value?: string
  /** 非受控默认值：仅用于首次渲染的初始值；传入 value 后这个字段被忽略 */
  defaultValue?: string
  placeholder?: string
  /** 禁用：不触发 onChange、不显示清除按钮，且无法被 Tab 聚焦 */
  disabled?: boolean
  /** 只读：可聚焦复制，不修改值、不显示清除按钮 */
  readOnly?: boolean
  embedded?:boolean
  trailing?:ReactNode
  contentSized?:boolean
  /** 清除图标，默认沿用库内线性图标；业务可选择已有面性版本 */
  clearIcon?: IconName
  /** 转发为原生 maxlength 属性 */
  maxLength?: number
  onChange?: (payload: { value: string }) => void
  /** 无障碍名称；没有外部 <label htmlFor> 关联时必须传（见 rules.md） */
  'aria-label'?: string
  /** 供外部 <label htmlFor> 关联到这个输入框 */
  id?: string
  className?: string
}

const markers = componentMarkers(inputMeta)

// type="search" 的圆角胶囊样式取自「搜索栏」白色输入区（Figma AJikPirZmrpaP59L6Gqhnn 25699:17908；圆角 16、白底，
// 白色精确等于 color.bg.card），高度取该组件的整行高度 32px（上下内边距 2 + 最高的子元素
// "搜索"按钮高 28）；本组件没有 AI 入口/扫码图标/搜索按钮（那些是更高层「搜索栏」
// 业务组件的组合职责，不属于通用 Input），水平内边距统一取该组件左侧内边距 9（右侧 2 是因为紧贴
// 搜索按钮，本组件没有这个按钮，两侧对称改用 9px，见 rules.md「决策：type=search 的取值」）。
// type="text" 的矩形样式没有现成组件可搬运，取 Figma「备注」屏输入框
// （node 25720:189503/189511）的 9px 内边距（fig.xml 几何：占位文字 x=9,y=9，字数行右边距
// 354-(9+301+35)=9），背景/圆角取本仓库既有语义值（bg-page + rounded-6，与 Dialog 输入类结构切换前
// 的临时样式一致，无独立 Figma 取值，见 rules.md）。
const TYPE_CLASS: Record<InputType, string> = {
  text: 'rounded-6 bg-page px-9 py-9',
  search: 'rounded-full bg-card px-9',
}

const CLEAR_ICON_SIZE = 16

/**
 * 单行文本输入：受控 `value`+`onChange`、非受控 `defaultValue`；`type="search"` 时视觉参考
 * 「搜索栏」白色圆角输入区，`type="text"`（默认）时视觉参考 Figma「备注」屏输入框（详细取值来源见
 * rules.md）。清除按钮（`circle-Close`）仅在有值且未禁用时出现，点击清空值、调用 `onChange('')`
 * 并把焦点还给输入框（task-13-rulings.md 13a 裁决 3）。原生 `<input>` 始终是 `type="text"`——
 * 不随本组件的 `type` prop 切到 HTML `type="search"`，避免 WebKit 原生的搜索清除按钮与本组件自己的
 * 清除按钮重复出现。
 */
export function Input({ type = 'text', value, defaultValue, placeholder, disabled = false, readOnly = false, embedded = false, trailing, contentSized = false, clearIcon = 'circle-Close', maxLength, onChange, 'aria-label': ariaLabel, id, className }: InputProps) {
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

  const showClear = !readOnly && !disabled && current.length > 0

  return (
    <div
      {...markers}
      className={['flex w-full items-center gap-6', embedded?'bg-transparent':TYPE_CLASS[type], disabled ? 'opacity-disabled' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={type === 'search' ? { height: vars.size['32'] } : undefined}
    >
      <input
        ref={inputRef}
        style={contentSized?{fieldSizing:'content',flex:'initial',minWidth:0}:undefined}
        type="text"
        value={current}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        maxLength={maxLength}
        id={id}
        aria-label={ariaLabel}
        className={["type-standard-14 text-primary placeholder:text-tertiary min-w-0 flex-1 border-none bg-transparent p-0 outline-none disabled:cursor-not-allowed", embedded && type === 'search' ? "h-44" : undefined].filter(Boolean).join(" ")}
      />
      {trailing}
      {showClear && (
        <Pressable aria-label="清除" onPress={handleClear} className="hit-area-min icon-tertiary relative inline-flex shrink-0 items-center justify-center text-center">
          <Icon name={clearIcon} size={CLEAR_ICON_SIZE} />
        </Pressable>
      )}
    </div>
  )
}
