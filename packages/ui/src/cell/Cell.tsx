import type { CSSProperties, MouseEvent } from 'react'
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

function stop(e: MouseEvent): void {
  e.stopPropagation()
}

const markers = componentMarkers(cellContract)

/**
 * 通用列表行：地址列表、订单条目、设置项等场景的一行（见 rules.md）。
 * 右侧「开关」「单选按钮」两种类型依赖尚未迁移的组件，本阶段只提供 default（文字+箭头）与 button。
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

      {trailing === 'button' ? (
        <div onClick={stop}>
          <Button size="medium" onPress={onButtonPress}>
            {buttonText}
          </Button>
        </div>
      ) : (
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
      )}
    </>
  )

  // trailing="button" 时整行内部已经有一个真正的 <button>（上面的 Button）；原生 <button> 不能再嵌套
  // 一层 <button>（Pressable 内部也是 <button>），嵌套的可交互元素是无效 HTML，浏览器行为不可预期。
  // 这种组合下整行不做成 Pressable，只保留鼠标可点（onClick），键盘只能到达内部的 Button——
  // 这是有意的限制，不是遗漏，见 rules.md。
  if (onPress != null && trailing !== 'button') {
    return (
      <Pressable {...markers} onPress={onPress} className={`${rowClassName} w-full text-left`} style={dividerStyle}>
        {content}
      </Pressable>
    )
  }

  return (
    <div {...markers} onClick={onPress} className={rowClassName} style={dividerStyle}>
      {content}
    </div>
  )
}
