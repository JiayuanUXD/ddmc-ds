import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { touchTargetExpansion } from '../token-values.js'
import { noticeBarContract } from './notice-bar.contract.js'

export type NoticeBarType = 'general' | 'important' | 'green-card'

export interface NoticeBarProps {
  /** 类型：general=深色底白字（默认），important=浅黄底警示色字，green-card=浅灰底深字 */
  type?: NoticeBarType
  /** 文案：单行展示，超出宽度用省略号截断 */
  text: string
  /** 左侧图标名：适用于 general/important；与 imageSrc 同传时 imageSrc 优先 */
  iconName?: IconName
  /** 左侧图片地址：适用于 general 的自定义图、green-card 的会员卡 logo */
  imageSrc?: string
  /** CTA 按钮文案：传入才画出按钮 */
  actionText?: string
  onAction?: () => void
  /** 是否画出关闭图标，默认 true；与是否可交互无关 */
  closable?: boolean
  onClose?: () => void
  className?: string
}

interface TypeStyle {
  bg: string
  text: string
  closeIcon: string
}

// ddds 源码：src/components/NoticeBar/NoticeBar.tsx 第 24-29 行的 isDark/isImportant 分支，
// 按本任务落地的三种类型改写（红包/倒计时未落地，见 rules.md）。important/green-card 的关闭图标
// 共用同一档「浅色底」取值（isDark 为假时 ddds 固定用 #B3B3B3=color.text.disabled），只有 general
// （isDark）单独用一档深色底专属反白关闭图标色。
const TYPE_STYLE: Record<NoticeBarType, TypeStyle> = {
  general: { bg: vars.noticeBar.bgDark, text: vars.color.text.inverse, closeIcon: vars.noticeBar.closeIconInverse },
  important: { bg: vars.color.status.warningSubtle, text: vars.color.status.warning, closeIcon: vars.color.text.disabled },
  'green-card': { bg: vars.color.bg.page, text: vars.color.text.primary, closeIcon: vars.color.text.disabled },
}

const rowStyle: CSSProperties = {
  borderRadius: vars.radius['8'],
  minHeight: vars.noticeBar.minHeight,
  paddingLeft: vars.space['12'],
  paddingRight: vars.space['12'],
  gap: vars.space['8'],
}

const markers = componentMarkers(noticeBarContract)

const CLOSE_ICON_SIZE = 16
const closeSlop = touchTargetExpansion(CLOSE_ICON_SIZE)
const closeStyle: CSSProperties = { padding: closeSlop, margin: -closeSlop }

const ACTION_HEIGHT_PX = 28
const actionSlop = touchTargetExpansion(ACTION_HEIGHT_PX)
const actionHitAreaStyle: CSSProperties = { paddingTop: actionSlop, paddingBottom: actionSlop, marginTop: -actionSlop, marginBottom: -actionSlop }
const actionPillStyle: CSSProperties = {
  backgroundColor: vars.color.brand.default,
  color: vars.color.text.inverse,
  height: vars.size['28'],
  paddingLeft: vars.space['12'],
  paddingRight: vars.space['12'],
  font: vars.noticeBar.actionText,
}

/**
 * 页面顶部通知条：系统消息、活动提醒、会员续费等（见 rules.md 的类型选择规则）。CTA 按钮与关闭
 * 图标都是「数据 prop 决定画不画，回调 prop 决定能不能交互」——task-9-rulings.md 裁决 2：没有回调
 * 时用 `OptionalPressable` 渲染视觉相同但不可交互的 `<span>`（mockup 场景），不是渲染一个按下去
 * 没反应的假按钮。整条容器本身不可聚焦、不包一层 Pressable——ddds 只让关闭图标和 CTA 按钮本身可点，
 * 不是整条通知条可点。
 */
export function NoticeBar({ type = 'general', text, iconName, imageSrc, actionText, onAction, closable = true, onClose, className }: NoticeBarProps) {
  const style = TYPE_STYLE[type]
  const imageSize = type === 'green-card' ? vars.size['30'] : vars.size['18']

  return (
    <div
      {...markers}
      role="status"
      className={['flex w-full items-center', className].filter(Boolean).join(' ')}
      style={{ ...rowStyle, backgroundColor: style.bg, color: style.text }}
    >
      {imageSrc ? (
        <img src={imageSrc} alt="" className="shrink-0 rounded-full object-cover" style={{ width: imageSize, height: imageSize }} />
      ) : (
        iconName && <Icon name={iconName} size={16} className="shrink-0" />
      )}

      <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap" style={{ font: vars.noticeBar.text }}>
        {text}
      </span>

      {actionText != null && (
        <OptionalPressable onPress={onAction} className="inline-flex shrink-0 items-center justify-center" style={actionHitAreaStyle}>
          <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full" style={actionPillStyle}>
            {actionText}
          </span>
        </OptionalPressable>
      )}

      {closable && (
        <OptionalPressable aria-label="关闭通知" onPress={onClose} className="inline-flex shrink-0 items-center justify-center" style={{ ...closeStyle, color: style.closeIcon }}>
          <Icon name="Close" size={16} />
        </OptionalPressable>
      )}
    </div>
  )
}
