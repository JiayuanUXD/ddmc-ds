import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { Icon } from '../icon/Icon.js'
import type { IconName } from '../icon/names.js'
import { OptionalPressable } from '../pressable/Pressable.js'
import { noticeBarMeta } from './notice-bar.meta.js'
import { NoticeBarText } from './NoticeBarText.js'

/** 配色（2026-10-28 起 type 只管配色；原 white-button 迁移为 white-neutral + layout="close-first"，不留别名） */
export type NoticeBarType = 'general' | 'important' | 'green-card' | 'white' | 'white-neutral'

/** 排版：default=图标·文字·按钮·关闭（现状）；close-first=关闭在最左、不画左侧图标、文字 14、渐变按钮 24（原 white-button 的全部排版） */
export type NoticeBarLayout = 'default' | 'close-first'

export interface NoticeBarProps {
  /** 类型：general=深色底白字（默认），important=浅黄底深黄棕字（夜间为警示黄），green-card=浅灰底深字，white=白底品牌绿字（Figma 10139:52293「颜色=白色」，接手 T12），
   * white-neutral=白底深灰字（Figma 10079:54927「颜色=白色」的配色，接手 T13；2026-10-28 从 white-button 拆出）。
   * 白色两种（white / white-neutral）自带白色卡片外框（radius.card、内边距 9）；深色/浅灰三种用通栏外框 */
  type?: NoticeBarType
  /** 排版：默认 default。close-first=关闭在最左、不画左侧图标（iconName / imageSrc 不生效）、文字 14、右侧渐变按钮高 24、内边距上下 6 左右 9
   * （Figma 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，接手 T13）。只有 type="white-neutral" 有 close-first 的设计稿：
   * 其它配色搭 close-first 时退回 default 排版（开发环境在控制台提示一次，见 resolveLayout） */
  layout?: NoticeBarLayout
  /** 文案：单行展示；超出宽度时停顿滚动（开了「减少动态效果」或没超出时用省略号截断），见 NoticeBarText */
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

// 「NoticeBar」（设计参考 Figma An7YbG0EWIpL2ha3r1Wd0B 8284:16421）按深色/重要两种情况取色，
// 按本任务落地的三种类型改写（红包/倒计时未落地，见 rules.md）。important/green-card 的关闭图标
// 共用同一档「浅色底」取值（浅色底时固定用 #B3B3B3=color.text.disabled），只有 general
// （isDark）单独用一档深色底专属反白关闭图标色。
const TYPE_STYLE: Record<NoticeBarType, TypeStyle> = {
  general: { bg: vars.noticeBar.bgDark, text: vars.color.text.inverse, closeIcon: vars.noticeBar.closeIconInverse },
  important: { bg: vars.color.status.warningSubtle, text: vars.noticeBar.importantText, closeIcon: vars.color.text.disabled },
  'green-card': { bg: vars.color.bg.page, text: vars.color.text.primary, closeIcon: vars.color.text.disabled },
  // 接手 T12：Figma AJikPirZmrpaP59L6Gqhnn 通知条组件 10139:52293「左边=icon+文字信息, 右边=关闭, 颜色=白色」，以提单页帧实例 25720:188906 为准：
  // 底 #FFFFFF（实例覆盖；母版是 #FFFFFF@0.9 + 背景模糊 4）、Notice 16 描边 #00B740、文字 #00B740、关闭 16 描边 #808080
  white: { bg: vars.color.bg.card, text: vars.color.text.brand, closeIcon: vars.color.text.tertiary },
  // 接手 T13：Figma AJikPirZmrpaP59L6Gqhnn 通知条组件 10079:54927「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，以订单详情帧实例 25708:176002 为准（2026-10-28 起这是 white-neutral 的配色，排版见 layout="close-first"）：
  // 底 #FFFFFF、文字 #333333（I25708:176002;4566:38493 → notice-bar.white-neutral-text，2026-10-29 由 white-button-text 改名）、关闭 16 描边 #999999（I25708:176002;4566:38500;1041:23656 → notice-bar.close-icon-muted）
  'white-neutral': { bg: vars.color.bg.card, text: vars.noticeBar.whiteNeutralText, closeIcon: vars.noticeBar.closeIconMuted },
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
// 高度由内容撑出 9 + 16 + 9 = 34，不套 notice-bar.min-height（40，其它类型的值）。其余三种类型的版式不变。
const whiteRowStyle: CSSProperties = {
  borderRadius: vars.radius.card,
  padding: vars.space['9'],
  gap: vars.space['9'],
}

// 接手 T13：close-first 排版（原 white-button 类型）的版式按帧实例 25708:176002——r=12（radius.card）、内边距 6/9（25708:176002 pad 6/9/6/9）、左组与按钮之间 9
// （I25708:176002;4566:38492 gap 9）、关闭与文字之间 3（I25708:176002;4566:38506 gap 3）、文字 14/16/400（type-standard-14）；高 6 + 24 + 6 = 36。
// 按钮「去开启」（I25708:176002;4566:38494，组件 5303:190815 Medium Primary）：高 24、r=100（radius.full）、渐变 #24D64E→#2DBA59（gradient.brand）、
// 左右内边距 9（3175:13729 pad 5/9）、文字 12/14/400 白（3175:13732，type-standard-12）。
const closeFirstRowStyle: CSSProperties = {
  borderRadius: vars.radius.card,
  paddingTop: vars.space['6'],
  paddingBottom: vars.space['6'],
  paddingLeft: vars.space['9'],
  paddingRight: vars.space['9'],
  gap: vars.space['9'],
}

const gradientPillStyle: CSSProperties = {
  backgroundImage: vars.gradient.brand,
  color: vars.color.text.inverse,
  height: vars.size['24'],
  paddingLeft: vars.space['9'],
  paddingRight: vars.space['9'],
}

const markers = componentMarkers(noticeBarMeta)

/** 只有 white-neutral 有 close-first 的设计稿；别的配色搭 close-first 退回 default 排版，并在开发环境提示一次（同一种组合不重复刷屏）。 */
const warnedLayoutCombos = new Set<string>()
function resolveLayout(type: NoticeBarType, layout: NoticeBarLayout): NoticeBarLayout {
  if (layout !== 'close-first' || type === 'white-neutral') return layout
  if (import.meta.env?.DEV && !warnedLayoutCombos.has(type)) {
    warnedLayoutCombos.add(type)
    console.warn(`[NoticeBar] layout="close-first" 只支持 type="white-neutral"（没有其它配色的设计稿），type="${type}" 已退回 default 排版`)
  }
  return 'default'
}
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
 * 没反应的假按钮。整条容器本身不可聚焦、不包一层 Pressable——只有关闭图标和 CTA 按钮本身可点，
 * 不是整条通知条可点。
 */
export function NoticeBar({
  type = 'general',
  layout = 'default',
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

  if (resolveLayout(type, layout) === 'close-first') {
    return (
      <div
        {...markers}
        role="status"
        className={['flex w-full items-center', className].filter(Boolean).join(' ')}
        style={{ ...closeFirstRowStyle, backgroundColor: style.bg, color: style.text }}
      >
        {/* 左组不加 overflow-hidden：关闭图标的 hit-area-min-s 热区要往左探出左组（文字自己截断） */}
        <span className="flex min-w-0 flex-1 items-center" style={{ gap: vars.space['3'] }}>
          {closable && (
            // 关闭在最左：热区只往左扩（hit-area-min-s，右缘钉在图标右缘），不盖住右边的文字
            <OptionalPressable
              aria-label={closeAriaLabel}
              onPress={onClose}
              className="hit-area-min-s relative inline-flex shrink-0 items-center justify-center text-center"
              style={{ color: style.closeIcon }}
            >
              <Icon name="Close" size={16} />
            </OptionalPressable>
          )}
          <NoticeBarText text={text} className="type-standard-14 min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap" />
        </span>

        {actionText != null && (
          <OptionalPressable onPress={onActionPress} className="hit-area-min-y relative inline-flex shrink-0 items-center justify-center text-center">
            <span className="type-standard-12 inline-flex items-center justify-center whitespace-nowrap rounded-full" style={gradientPillStyle}>
              {actionText}
            </span>
          </OptionalPressable>
        )}
      </div>
    )
  }

  if (type === 'white' || type === 'white-neutral') {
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
          <NoticeBarText text={text} className="type-standard-12 min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap" />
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

      <NoticeBarText text={text} className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap" style={{ font: vars.noticeBar.text }} />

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
