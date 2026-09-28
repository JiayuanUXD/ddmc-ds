import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { notificationContract } from './notification.contract.js'

export type NotificationImportance = 'default' | 'general' | 'important'
export type NotificationLeading = 'default' | 'icon' | 'tag'

export interface NotificationProps {
  /** 重要度：default=白色半透明+模糊（默认），general=浅灰底，important=浅红底 */
  importance?: NotificationImportance
  /** 左侧修饰：default=仅文案（默认），icon=图标+文案，tag=pill 标签+文案 */
  leading?: NotificationLeading
  /** 文案：单行展示，不换行 */
  text: string
  /** 左侧图标名：仅 leading=icon 时生效，默认 "Notice" */
  iconName?: IconName
  /** 标签文字：仅 leading=tag 时生效，默认「温馨提示」 */
  tagText?: string
  /** 是否画出关闭图标，默认 false；与是否可交互无关 */
  closable?: boolean
  onClose?: () => void
  /** 关闭图标的无障碍名称；默认"关闭通知"（CONVENTIONS.md §5：可覆盖 + 有上下文默认值，不写死） */
  closeAriaLabel?: string
  className?: string
}

const DEFAULT_CLOSE_ARIA_LABEL = '关闭通知'

// ddds 源码：src/components/Notification/Notification.tsx 第 19-28 行。importance="default" 且
// leading="tag" 时背景改为纯白、不带模糊，是 ddds 自己的特例分支（第 25 行 `左侧 === '标签' ?
// light.white : 'rgba(255,255,255,0.8)'`），不是随 leading 派生的通用规则——下面用一次显式判断
// 覆盖这一种组合，而不是让 BG 表本身多一维。
const BG: Record<NotificationImportance, string> = {
  important: vars.color.status.errorSubtle,
  general: vars.color.bg.page,
  default: vars.notification.bgDefault,
}

const rowStyle: CSSProperties = {
  gap: vars.space['12'],
  paddingLeft: vars.space['12'],
  paddingRight: vars.space['12'],
  paddingTop: vars.space['6'],
  paddingBottom: vars.space['6'],
  borderRadius: vars.radius['12'],
  minHeight: vars.size['30'],
}

const tagStyle: CSSProperties = {
  borderRadius: vars.radius['3'],
  paddingLeft: vars.space['3'],
  paddingRight: vars.space['3'],
  paddingTop: vars.size['1'],
  paddingBottom: vars.size['1'],
}

const markers = componentMarkers(notificationContract)

/**
 * 页面顶部或模块内的单行提示条：固定展示、不打断用户操作（见 rules.md）。左侧修饰（图标/标签）
 * 与关闭图标都不做成整条可点——只有关闭图标本身可交互，且遵循 task-9-rulings.md 裁决 2：
 * `closable` 数据 prop 决定画不画，`onClose` 回调决定能不能交互（`OptionalPressable`）。
 */
export function Notification({
  importance = 'default',
  leading = 'default',
  text,
  iconName = 'Notice',
  tagText = '温馨提示',
  closable = false,
  onClose,
  closeAriaLabel = DEFAULT_CLOSE_ARIA_LABEL,
  className,
}: NotificationProps) {
  const isDefaultTag = importance === 'default' && leading === 'tag'
  const useBlur = importance === 'default' && !isDefaultTag
  const bg = isDefaultTag ? vars.color.bg.card : BG[importance]
  const isImportant = importance === 'important'
  const tagBg = isImportant ? vars.notification.tagBgImportant : vars.notification.tagBg
  const tagColor = isImportant ? vars.color.status.error : vars.color.text.inverse

  return (
    <div
      {...markers}
      role="status"
      className={['flex items-center', className].filter(Boolean).join(' ')}
      style={{ ...rowStyle, backgroundColor: bg, backdropFilter: useBlur ? `blur(${vars.notification.blur})` : undefined }}
    >
      <div className="flex min-w-0 flex-1 items-center" style={{ gap: vars.space['6'] }}>
        {leading === 'icon' && <Icon name={iconName} size={16} className="icon-primary shrink-0" />}
        {leading === 'tag' && (
          <span className="type-paragraph-10 shrink-0 whitespace-nowrap" style={{ ...tagStyle, backgroundColor: tagBg, color: tagColor }}>
            {tagText}
          </span>
        )}
        <span className="type-standard-12 text-primary min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{text}</span>
      </div>

      {closable && (
        <OptionalPressable
          aria-label={closeAriaLabel}
          onPress={onClose}
          className="hit-area-min icon-tertiary relative inline-flex shrink-0 items-center justify-center"
        >
          <Icon name="Close" size={16} />
        </OptionalPressable>
      )}
    </div>
  )
}
