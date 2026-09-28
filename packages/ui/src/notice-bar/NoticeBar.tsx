import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { spaceToPx, touchTargetExpansion } from '../token-values.js'
import type { SpaceStep } from '../token-values.js'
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
  /** CONVENTIONS.md §2：CTA 是这条通知条上唯一的"操作"点击目标（原名 onAction），属于次要点击目标，
   * 按 on<Target>Press 命名 */
  onActionPress?: () => void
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

/** 行内元素间距；关闭按钮的左侧热区只扩到这个间距为止（见 closeStyle） */
const ROW_GAP: SpaceStep = '8'

const rowStyle: CSSProperties = {
  borderRadius: vars.radius['8'],
  minHeight: vars.noticeBar.minHeight,
  paddingLeft: vars.space['12'],
  paddingRight: vars.space['12'],
  gap: vars.space[ROW_GAP],
}

const markers = componentMarkers(noticeBarContract)

const CLOSE_ICON_SIZE = 16
const closeSlop = touchTargetExpansion(CLOSE_ICON_SIZE)
// 关闭图标左边紧挨着 CTA（绿卡类型两者同时出现）：对称地四周各扩 closeSlop 会让关闭热区越过行间距、
// 盖住 CTA 胶囊右侧约 6px（Task 9 复审）。左侧只扩到行间距为止，少扩的部分补到右侧（右侧是通知条
// 外缘，没有其它控件），总宽度仍是 size.touch.min；每一侧 padding 与 margin 相互抵消，图标位置与布局不变。
const closeSlopLeft = Math.min(closeSlop, spaceToPx(ROW_GAP))
const closeSlopRight = 2 * closeSlop - closeSlopLeft
const closeStyle: CSSProperties = {
  paddingTop: closeSlop,
  paddingBottom: closeSlop,
  marginTop: -closeSlop,
  marginBottom: -closeSlop,
  paddingLeft: closeSlopLeft,
  marginLeft: -closeSlopLeft,
  paddingRight: closeSlopRight,
  marginRight: -closeSlopRight,
}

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
export function NoticeBar({ type = 'general', text, iconName, imageSrc, actionText, onActionPress, closable = true, onClose, className }: NoticeBarProps) {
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
        <OptionalPressable onPress={onActionPress} className="inline-flex shrink-0 items-center justify-center" style={actionHitAreaStyle}>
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
