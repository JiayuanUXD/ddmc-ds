import type { ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { HomeIndicator } from '../home-indicator/HomeIndicator.js'
import { Icon } from '../icon/Icon.js'
import { keyboardContract } from './keyboard.contract.js'

export type KeyboardMode = 'upper' | 'lower' | 'symbol'

export interface KeyboardProps {
  /** 模式：upper=字母大写（默认）、lower=字母小写、symbol=数字/符号 */
  mode?: KeyboardMode
  /** 整个键盘的无障碍名称（role="img"）；默认"键盘（示意）"，可覆盖（CONVENTIONS.md §5：
   * Track B 收口） */
  ariaLabel?: string
  className?: string
}

const DEFAULT_ARIA_LABEL = '键盘（示意）'

const markers = componentMarkers(keyboardContract)

// 按键数据：ddds 键盘.tsx 第 15-23 行，逐字符原样保留。
const UPPER_ROW_1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P']
const UPPER_ROW_2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L']
const UPPER_ROW_3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
const LOWER_ROW_1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']
const LOWER_ROW_2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l']
const LOWER_ROW_3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm']
const SYMBOL_ROW_1 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
const SYMBOL_ROW_2 = ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"']
const SYMBOL_ROW_3 = ['.', ',', '?', '!', "'"]

/** 字母键：ddds 键盘.tsx 第 72-91 行 LetterKey。大写居中，小写按基线下沉对齐
 * （`items-end pb-6`，ddds 第 77-79 行 `alignItems:'flex-end', paddingBottom:6`，6px 复用既有
 * `space.6`）；圆角/阴影是键盘专属组件值（不在通用阶梯内），字体/字距是键盘专属排版组件值
 * （字族为系统字体字面量，不是本设计系统的中文 UI 字体，见 keyboard.json 说明）。 */
function LetterKey({ label, lowercase }: { label: string; lowercase: boolean }) {
  const font = lowercase ? vars.keyboard.letterLower : vars.keyboard.letterUpper
  const letterSpacing = lowercase ? vars.keyboard.letterLowerLetterSpacing : vars.keyboard.letterUpperLetterSpacing
  return (
    <span
      className={['flex h-42 min-w-0 flex-1 justify-center bg-card', lowercase ? 'items-end pb-6' : 'items-center'].join(' ')}
      style={{ borderRadius: vars.keyboard.keyRadius, boxShadow: vars.keyboard.keyShadow }}
    >
      <span style={{ font, letterSpacing }}>{label}</span>
    </span>
  )
}

/** 功能键：ddds 键盘.tsx 第 93-114 行 FnKey。`wide` 对应 123/ABC/return 三个键的 85.5px 宽度；
 * `grow` 对应 space 键的 flex:1；不传两者时是 42px 见方（与字母键同高，见 ddds 第 156/159/171 行
 * width:42 的左右两侧功能键）。文案长度 >3 时切到「长文案」排版档（ddds 第 106 行
 * `label.length <=3 ? 13 : 16`），`icon` 存在时忽略 `label`（Shift/删除两个功能键用图标代替文字，
 * 见「决策：功能键图标」）。 */
function FnKey({ label, icon, wide = false, grow = false }: { label?: string; icon?: ReactNode; wide?: boolean; grow?: boolean }) {
  const isLong = label != null && label.length > 3
  const font = isLong ? vars.keyboard.fnLabelLong : vars.keyboard.fnLabelShort
  const letterSpacing = isLong ? vars.keyboard.fnLabelLongLetterSpacing : vars.keyboard.fnLabelShortLetterSpacing
  return (
    <span
      className={['flex h-42 shrink-0 items-center justify-center', grow ? 'flex-1' : ''].filter(Boolean).join(' ')}
      style={{
        width: grow ? undefined : wide ? vars.keyboard.fnKeyWideWidth : vars.size['42'],
        backgroundColor: vars.keyboard.keySecondaryBg,
        borderRadius: vars.keyboard.keyRadius,
        boxShadow: vars.keyboard.keyShadow,
      }}
    >
      {icon ?? (label != null && <span style={{ font, letterSpacing }}>{label}</span>)}
    </span>
  )
}

/**
 * iOS 系统键盘弹出态 mockup，**仅用于原型示意，不是可输入的键盘**：不响应任何点击/键入，内部没有
 * 一个可聚焦元素（没有 `<button>`、没有 `tabindex`）。整体通过 `role="img"` +
 * `aria-label="键盘（示意）"` 暴露成单个图片语义元素，内部结构额外标 `aria-hidden`
 * （task-13-rulings.md 13a 裁决 6）——双重保险：一些辅助技术即使遇到 `role="img"` 也可能下钻子树，
 * `aria-hidden` 确保内部键位文字/图标不会被逐个朗读。
 *
 * 底部内置 `<HomeIndicator mode="light">`（对应 ddds 键盘.tsx 第 196-203 行的黑色横条，
 * `home-indicator/rules.md`"常见误用"一节已经预留了这条迁移说明），调用方不需要、也不应该在
 * `Keyboard` 外面再叠加一个 `<HomeIndicator>`。
 */
export function Keyboard({ mode = 'upper', ariaLabel = DEFAULT_ARIA_LABEL, className }: KeyboardProps) {
  const isUpper = mode === 'upper'
  const isLower = mode === 'lower'
  const isSymbol = mode === 'symbol'
  const row1 = isSymbol ? SYMBOL_ROW_1 : isUpper ? UPPER_ROW_1 : LOWER_ROW_1
  const row2 = isSymbol ? SYMBOL_ROW_2 : isUpper ? UPPER_ROW_2 : LOWER_ROW_2
  const row3 = isSymbol ? SYMBOL_ROW_3 : isUpper ? UPPER_ROW_3 : LOWER_ROW_3
  const lowercase = isLower

  return (
    <div
      {...markers}
      role="img"
      aria-label={ariaLabel}
      className={['relative w-full', className].filter(Boolean).join(' ')}
      style={{
        backgroundColor: vars.keyboard.bg,
        backdropFilter: `blur(${vars.keyboard.backdropBlur})`,
        WebkitBackdropFilter: `blur(${vars.keyboard.backdropBlur})`,
      }}
    >
      <div aria-hidden style={{ color: vars.keyboard.keyText }}>
        <div className="flex gap-5 px-5 pt-8">
          {row1.map((k) => (
            <LetterKey key={k} label={k} lowercase={lowercase} />
          ))}
        </div>

        <div className={['flex gap-5 pt-12', isSymbol ? 'px-5' : 'px-24'].join(' ')}>
          {row2.map((k) => (
            <LetterKey key={k} label={k} lowercase={lowercase && !isSymbol} />
          ))}
        </div>

        <div className="flex gap-5 px-5 pt-14">
          {isSymbol ? <FnKey label="#+=" /> : <FnKey icon={<Icon name={isUpper ? 'Shift filled' : 'Shift'} size={16} />} />}
          <div className="mx-9 flex flex-1 gap-5">
            {row3.map((k) => (
              <LetterKey key={k} label={k} lowercase={lowercase} />
            ))}
          </div>
          <FnKey icon={<Icon name="Backspace" size={16} />} />
        </div>

        <div className="flex gap-6 px-5 pt-14">
          <FnKey label={isSymbol ? 'ABC' : '123'} wide />
          <FnKey label="space" grow />
          <FnKey label="return" wide />
        </div>

        <div className="flex items-center justify-between px-24" style={{ paddingTop: vars.keyboard.emojiRowPaddingTop }}>
          <Icon name="Emoji" size={24} />
          <Icon name="Microphone" size={24} />
        </div>

        <HomeIndicator mode="light" />
      </div>
    </div>
  )
}
