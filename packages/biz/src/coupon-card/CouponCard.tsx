import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { couponCardMeta } from './coupon-card.meta.js'
import expandArrow from './assets/expand-arrow.svg'
import greenCardBadge from './assets/green-card-badge.svg'

export type CouponCardType = 'member' | 'regular'
export type CouponCardButton = 'use' | 'claim' | 'expand' | 'none'

export interface CouponCardProps {
  /** 类型：member=会员券（金色系），regular=普通券（红色系）。默认 regular */
  type?: CouponCardType
  /** 面额数字，如 "8"，不要自己带 ¥ */
  amount: string
  /** 使用门槛，如 "满 55 元使用" */
  threshold: string
  title: string
  /** 标题前绿卡角标（会员券专属）。默认 false */
  memberBadge?: boolean
  /** 有效期前的红色临期提示，如 "剩 3 天" */
  remainingHint?: string
  /** 如 "有效期至 2026-08-31 23:59" */
  expiry: string
  /** 会员券专属的金色说明文字，如 "已膨胀" */
  note?: string
  /** 底部使用范围说明，传入时可点击 */
  scope?: string
  /** 右侧按钮：use=去使用，claim=立即领取，expand=立即膨胀，none=无按钮。默认 use */
  button?: CouponCardButton
  /** 左上角"已膨胀"印章（会员券专属）。默认 false */
  expanded?: boolean
  onButtonPress?: () => void
  onScopePress?: () => void
  className?: string
}

interface ThemeSpec {
  /** 面额文字、去使用按钮文字（会员券两者同值） */
  accent: string
  /** 卡片描边 */
  border: string
  /** 面额区与信息区之间的虚线分隔色 */
  divider: string
  /** 面额区背景渐变 */
  bg: string
  /** 「去使用」按钮背景渐变 */
  useBg: string
  /** 「去使用」按钮文字色 */
  useText: string
}

// 会员券金色系、普通券红色系，取值见 packages/tokens/src/component/coupon-card.json；
// 普通券的 accent 直接复用语义值 color.price.default（与 accentRed.primary 同值），不重复登记组件值
const THEME: Record<CouponCardType, ThemeSpec> = {
  member: {
    accent: vars.couponCard.memberAccent,
    border: vars.couponCard.memberBorder,
    divider: vars.couponCard.memberDivider,
    bg: vars.couponCard.memberBg,
    useBg: vars.couponCard.memberButtonBg,
    useText: vars.couponCard.memberAccent,
  },
  regular: {
    accent: vars.color.price.default,
    border: vars.couponCard.regularBorder,
    divider: vars.couponCard.regularBorder,
    bg: vars.couponCard.regularBg,
    useBg: vars.couponCard.ctaBg,
    useText: vars.color.text.inverse,
  },
}

const buttonPillStyle = (backgroundImage: string, color: string): CSSProperties => ({
  backgroundImage,
  color,
  font: vars.couponCard.buttonText,
})

function ButtonContent({ button, theme }: { button: CouponCardButton; theme: ThemeSpec }): ReactNode {
  switch (button) {
    case 'use':
      return (
        <span className="flex items-center gap-3 rounded-14 px-9 py-6" style={buttonPillStyle(theme.useBg, theme.useText)}>
          去使用 <Icon name="Right 2" size={12} />
        </span>
      )
    case 'claim':
      return (
        <span className="flex items-center justify-center rounded-14 px-9 py-6" style={buttonPillStyle(vars.couponCard.ctaBg, vars.color.text.inverse)}>
          立即领取
        </span>
      )
    case 'expand':
      return (
        <span
          className="relative flex items-center rounded-14 py-6 pl-9 pr-12"
          style={{ height: vars.couponCard.expandHeight, ...buttonPillStyle(vars.couponCard.expandBg, vars.color.text.inverse) }}
        >
          立即膨胀
          <img
            src={expandArrow}
            alt=""
            className="absolute top-4"
            style={{ left: vars.couponCard.expandArrowLeft, width: vars.couponCard.expandArrowWidth, height: vars.couponCard.expandArrowHeight }}
          />
        </span>
      )
    case 'none':
      return null
  }
}

const markers = componentMarkers(couponCardMeta)

/**
 * 优惠券卡片：左侧面额区 + 右侧信息区 + 右侧按钮，颜色/渐变按 `type` 整体切换主题（见 rules.md）。
 * 「使用范围」行与右侧按钮都用 `OptionalPressable`：`onScopePress`/`onButtonPress` 提供时是原生
 * button（键盘可达），缺席时是视觉相同但不可交互的 span（P1-R11，见
 * packages/ui/src/pressable/rules.md）——`scope`/`button` 只控制"要不要显示这一行/这个按钮"，
 * 不代表它一定可交互，两件事分开判断。对比 ddds 仍保留两处简化：「使用范围」分隔线不用负外边距
 * 延伸到按钮下方、「立即领取」按钮不固定 `w-[69px]`——评审已确认可以接受，详见 rules.md 的决策记录。
 */
export function CouponCard({
  type = 'regular',
  amount,
  threshold,
  title,
  memberBadge = false,
  remainingHint,
  expiry,
  note,
  scope,
  button = 'use',
  expanded = false,
  onButtonPress,
  onScopePress,
  className,
}: CouponCardProps) {
  const theme = THEME[type]
  const hasButton = button !== 'none'

  const cardStyle: CSSProperties = {
    borderWidth: vars.size['0-5'],
    borderStyle: 'solid',
    borderColor: theme.border,
  }
  const amountPanelStyle: CSSProperties = {
    width: vars.couponCard.amountWidth,
    backgroundImage: theme.bg,
    borderRightWidth: vars.size['0-5'],
    borderRightStyle: 'dashed',
    borderRightColor: theme.divider,
    color: theme.accent,
  }
  const stampStyle: CSSProperties = {
    width: vars.couponCard.stampSize,
    height: vars.couponCard.stampSize,
    borderWidth: vars.size['1'],
    borderStyle: 'solid',
    borderColor: vars.couponCard.stampColor,
    color: vars.couponCard.stampColor,
    // number 类型组件值（不带单位），按 sheet.max-height 的先例用 calc(... * 1deg) 换算成角度
    transform: `rotate(calc(${vars.couponCard.stampRotation} * 1deg))`,
  }
  const scopeDividerStyle: CSSProperties = {
    borderTopWidth: vars.size['0-5'],
    borderTopStyle: 'dashed',
    borderTopColor: vars.couponCard.divider,
  }

  return (
    <div {...markers} className={['relative flex w-full items-stretch overflow-hidden rounded-12', className].filter(Boolean).join(' ')} style={cardStyle}>
      <div
        className="relative flex shrink-0 flex-col items-center justify-center gap-3 px-9 py-15"
        style={{ ...amountPanelStyle, minHeight: vars.couponCard.panelMinHeight }}
      >
        <div className="flex items-end justify-center">
          <span className="type-price-14">¥</span>
          <span className="type-price-36">{amount}</span>
        </div>
        <p className="w-full text-center type-standard-11">{threshold}</p>
        {expanded && (
          <span className="absolute -top-6 right-2 flex items-center justify-center rounded-full type-standard-11" style={stampStyle}>
            已膨胀
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-9 bg-card px-9">
        {/* 外层 min-h（panel-min-height）与左侧面额区一致，保证有无「使用范围」行的卡片同高；
            内层 min-h（content-min-height）只包住标题/剩余提示/说明这一段，不含「使用范围」——
            与 ddds 的两层嵌套一致，见 rules.md */}
        <div className="flex min-w-0 flex-1 flex-col justify-center" style={{ minHeight: vars.couponCard.panelMinHeight }}>
          <div className="flex flex-col justify-center gap-6 py-15" style={{ minHeight: vars.couponCard.contentMinHeight }}>
            <div className="flex items-center gap-6">
              {memberBadge && <img src={greenCardBadge} alt="绿卡" className="size-18 shrink-0" />}
              <p className="min-w-0 flex-1 truncate type-header-14 text-primary">{title}</p>
            </div>
            <p className="type-standard-11 text-secondary">
              {remainingHint && (
                <span className="text-price" style={{ font: vars.couponCard.hintText }}>
                  {remainingHint}{' '}
                </span>
              )}
              {expiry}
            </p>
            {note && (
              <p className="type-standard-11" style={{ color: theme.accent }}>
                {note}
              </p>
            )}
          </div>
          {scope && (
            <OptionalPressable onPress={onScopePress} className="hit-area-min-y relative flex items-end gap-3 py-6 text-left text-tertiary" style={scopeDividerStyle}>
              <p className="min-w-0 flex-1 truncate type-paragraph-11">{scope}</p>
              <Icon name="Down 2" size={12} />
            </OptionalPressable>
          )}
        </div>
        {hasButton && (
          <OptionalPressable onPress={onButtonPress} className="hit-area-min relative flex shrink-0 text-center">
            <ButtonContent button={button} theme={theme} />
          </OptionalPressable>
        )}
      </div>
    </div>
  )
}
