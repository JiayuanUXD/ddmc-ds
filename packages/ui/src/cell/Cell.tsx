import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import { Button } from '../button/Button.js'
import { Pressable } from '../pressable/Pressable.js'
import { cellContract } from './cell.contract.js'

export type CellTrailing = 'default' | 'button'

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
  /** 右侧类型：default=文字+箭头，button=按钮。默认 default */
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
  onPress?: () => void
  className?: string
}

const dividerStyle: CSSProperties = { borderBottomWidth: vars.size['0-5'] }

const markers = componentMarkers(cellContract)

/**
 * 通用列表行：地址列表、订单条目、设置项等场景的一行（见 rules.md）。
 *
 * 交互结构（task-14-rulings.md 裁决 1，重做自 P1-R11 的"整行 div + 嵌套 Button"折中）：`onPress`
 * 存在时整行变成 `Pressable`——`trailing="button"` 也不例外，见下面 `renderTrailing` 对 `button`
 * 分支的说明，这种组合下尾部按钮永远不会是一个真正的嵌套 `<button>`，因此整行可以放心地变成
 * `Pressable`，不会出现无效的嵌套 HTML。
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

  // 整行是否做成 Pressable：onPress 存在就是——包含 trailing==="button"，因为上面 renderTrailing
  // 已经保证这种组合下尾部按钮绝不会是一个真正的嵌套 <button>，不会违反"一行只有一个可交互元素"
  // （裁决 1）。
  if (onPress != null) {
    return (
      <Pressable {...markers} onPress={onPress} className={`${rowClassName} w-full text-left`} style={dividerStyle}>
        {content}
      </Pressable>
    )
  }

  return (
    <div {...markers} className={rowClassName} style={dividerStyle}>
      {content}
    </div>
  )
}
