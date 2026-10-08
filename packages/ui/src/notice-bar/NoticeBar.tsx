import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { noticeBarMeta } from './notice-bar.meta.js'

export type NoticeBarType = 'general' | 'important' | 'green-card' | 'white'

export interface NoticeBarProps {
  /** 类型：general=深色底白字（默认），important=浅黄底警示色字，green-card=浅灰底深字，white=白底品牌绿字（Figma 10139:52293「颜色=白色」，接手 T12） */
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
  /** 关闭图标的无障碍名称；默认"关闭通知"（CONVENTIONS.md §5：可覆盖 + 有上下文默认值，不写死） */
  closeAriaLabel?: string
  className?: string
}

const DEFAULT_CLOSE_ARIA_LABEL = '关闭通知'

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
  // 接手 T12：Figma AJikPirZmrpaP59L6Gqhnn 通知条组件 10139:52293「左边=icon+文字信息, 右边=关闭, 颜色=白色」，以提单页帧实例 25720:188906 为准：
  // 底 #FFFFFF（实例覆盖；母版是 #FFFFFF@0.9 + 背景模糊 4）、Notice 16 描边 #00B740、文字 #00B740、关闭 16 描边 #808080
  white: { bg: vars.color.bg.card, text: vars.color.text.brand, closeIcon: vars.color.text.tertiary },
}

const rowStyle: CSSProperties = {
  borderRadius: vars.radius['8'],
  minHeight: vars.noticeBar.minHeight,
  paddingLeft: vars.space['12'],
  paddingRight: vars.space['12'],
  gap: vars.space['8'],
}

// 接手 T12：white 类型的版式按帧实例 25720:188906——r=12（radius.card）、四周内边距 9、左组（图标 + 文字）与关闭之间 9
// （I25720:188906;4566:38509 gap 9）、图标与文字之间 3（I25720:188906;4566:38519 gap 3）、文字 12/14/400（type-standard-12）；
// 高度由内容撑出 9 + 16 + 9 = 34，不套 notice-bar.min-height（40，ddds 的值）。其余三种类型的版式不变。
const whiteRowStyle: CSSProperties = {
  borderRadius: vars.radius.card,
  padding: vars.space['9'],
  gap: vars.space['9'],
}

const markers = componentMarkers(noticeBarMeta)
// 接手 T12：关闭图标与 CTA 按钮显式写 text-center（交接 §5.5：以 <button> 渲染、里面有块级后代的按钮要显式写对齐；
// PageNotice 楼层把 NoticeBar 放进页面后由 packages/blocks/test/browser/card-buttons.test.tsx 守着）。视觉不变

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
export function NoticeBar({
  type = 'general',
  text,
  iconName,
  imageSrc,
  actionText,
  onActionPress,
  closable = true,
  onClose,
  closeAriaLabel = DEFAULT_CLOSE_ARIA_LABEL,
  className,
}: NoticeBarProps) {
  const style = TYPE_STYLE[type]
  const imageSize = type === 'green-card' ? vars.size['30'] : vars.size['18']

  if (type === 'white') {
    return (
      <div
        {...markers}
        role="status"
        className={['flex w-full items-center', className].filter(Boolean).join(' ')}
        style={{ ...whiteRowStyle, backgroundColor: style.bg, color: style.text }}
      >
        <span className="flex min-w-0 flex-1 items-center overflow-hidden" style={{ gap: vars.space['3'] }}>
          {imageSrc ? (
            <img src={imageSrc} alt="" className="shrink-0 rounded-full object-cover" style={{ width: imageSize, height: imageSize }} />
          ) : (
            iconName && <Icon name={iconName} size={16} className="shrink-0" />
          )}
          <span className="type-standard-12 min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{text}</span>
        </span>

        {actionText != null && (
          <OptionalPressable onPress={onActionPress} className="hit-area-min-y relative inline-flex shrink-0 items-center justify-center text-center">
            <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full" style={actionPillStyle}>
              {actionText}
            </span>
          </OptionalPressable>
        )}

        {closable && (
          <OptionalPressable
            aria-label={closeAriaLabel}
            onPress={onClose}
            className="hit-area-min-e relative inline-flex shrink-0 items-center justify-center text-center"
            style={{ color: style.closeIcon }}
          >
            <Icon name="Close" size={16} />
          </OptionalPressable>
        )}
      </div>
    )
  }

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
        <OptionalPressable onPress={onActionPress} className="hit-area-min-y relative inline-flex shrink-0 items-center justify-center text-center">
          <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full" style={actionPillStyle}>
            {actionText}
          </span>
        </OptionalPressable>
      )}

      {closable && (
        <OptionalPressable
          aria-label={closeAriaLabel}
          onPress={onClose}
          className="hit-area-min-e relative inline-flex shrink-0 items-center justify-center text-center"
          style={{ color: style.closeIcon }}
        >
          <Icon name="Close" size={16} />
        </OptionalPressable>
      )}
    </div>
  )
}
