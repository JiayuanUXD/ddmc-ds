import type { ChangeEvent, CSSProperties } from 'react'
import { useId, useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { touchTargetExpansion } from '../token-values.js'
import { textAreaContract } from './text-area.contract.js'

export interface TextAreaProps {
  /** 受控值：传入后组件不再维护内部状态，需配合 onChange 使用 */
  value?: string
  /** 非受控默认值：仅用于首次渲染的初始值；传入 value 后这个字段被忽略 */
  defaultValue?: string
  placeholder?: string
  /** 禁用：不触发 onChange、不显示清除按钮，且无法被 Tab 聚焦 */
  disabled?: boolean
  /** 转发为原生 maxlength 属性；配合 showCount 显示字数统计的分母 */
  maxLength?: number
  /** 需要同时传 maxLength 才会渲染"n/max"字数统计；只传 showCount 不传 maxLength 不渲染 */
  showCount?: boolean
  onChange?: (payload: { value: string }) => void
  /** 无障碍名称；没有外部 <label htmlFor> 关联时必须传（见 rules.md） */
  'aria-label'?: string
  /** 供外部 <label htmlFor> 关联到这个输入框 */
  id?: string
  className?: string
}

const markers = componentMarkers(textAreaContract)

const CLEAR_ICON_SIZE = 16
const clearSlop = touchTargetExpansion(CLEAR_ICON_SIZE)
const clearHitStyle: CSSProperties = { padding: clearSlop, margin: -clearSlop }

/**
 * 多行文本输入：受控 `value`+`onChange`、非受控 `defaultValue`。视觉参考 Figma「备注」屏输入框
 * （node 25720:189511；内边距 9px 与最小高度 80px 来自这个节点的几何测量，见 rules.md「决策：内边距
 * 与最小高度」），背景/圆角沿用 `Input`（type="text"）同款处理（没有独立 Figma 依据，见其 rules.md）。
 * 清除按钮固定在右上角（`circle-Close`），字数统计固定在右下角（`showCount`+`maxLength` 同时传入时
 * 才渲染，通过 `aria-describedby` 关联到 textarea，task-13-rulings.md 13a 裁决 4）。
 */
export function TextArea({
  value,
  defaultValue,
  placeholder,
  disabled = false,
  maxLength,
  showCount = false,
  onChange,
  'aria-label': ariaLabel,
  id,
  className,
}: TextAreaProps) {
  const [internal, setInternal] = useState(defaultValue ?? '')
  const isControlled = value !== undefined
  const current = isControlled ? value : internal
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const reactId = useId()
  const countId = `${reactId}-text-area-count`

  function handleChange(e: ChangeEvent<HTMLTextAreaElement>): void {
    const next = e.target.value
    if (!isControlled) setInternal(next)
    onChange?.({ value: next })
  }

  function handleClear(): void {
    if (!isControlled) setInternal('')
    onChange?.({ value: '' })
    textareaRef.current?.focus()
  }

  const showClear = !disabled && current.length > 0
  const renderCount = showCount && maxLength != null

  return (
    <div
      {...markers}
      className={['relative flex w-full flex-col gap-3 rounded-6 bg-page p-9', disabled ? 'opacity-disabled' : '', className]
        .filter(Boolean)
        .join(' ')}
      style={{ minHeight: vars.textArea.minHeight }}
    >
      <textarea
        ref={textareaRef}
        value={current}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        id={id}
        aria-label={ariaLabel}
        aria-describedby={renderCount ? countId : undefined}
        className="type-standard-14 text-primary placeholder:text-tertiary min-h-0 w-full flex-1 resize-none border-none bg-transparent p-0 outline-none disabled:cursor-not-allowed"
        style={showClear ? { paddingRight: vars.size['24'] } : undefined}
      />
      {renderCount && (
        <span id={countId} className="type-standard-12 text-tertiary shrink-0 self-end">
          {current.length}/{maxLength}
        </span>
      )}
      {showClear && (
        <Pressable aria-label="清除" onPress={handleClear} className="icon-tertiary absolute right-0 top-0 inline-flex shrink-0 items-center justify-center" style={clearHitStyle}>
          <Icon name="circle-Close" size={CLEAR_ICON_SIZE} />
        </Pressable>
      )}
    </div>
  )
}
