import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { couponCardContract } from './coupon-card.contract.js'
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
        <span className="flex items-center gap-3 rounded-full px-9 py-6" style={buttonPillStyle(theme.useBg, theme.useText)}>
          去使用 <Icon name="Right 2" size={12} />
        </span>
      )
    case 'claim':
      return (
        <span className="flex items-center justify-center rounded-full px-9 py-6" style={buttonPillStyle(vars.couponCard.ctaBg, vars.color.text.inverse)}>
          立即领取
        </span>
      )
    case 'expand':
      return (
        <span className="flex items-center rounded-full px-9 py-6" style={buttonPillStyle(vars.couponCard.expandBg, vars.color.text.inverse)}>
          立即膨胀
        </span>
      )
    case 'none':
      return null
  }
}

const markers = componentMarkers(couponCardContract)

/**
 * 优惠券卡片：左侧面额区 + 右侧信息区 + 右侧按钮，颜色/渐变按 `type` 整体切换主题（见 rules.md）。
 * 对比 ddds：卡片高度不再靠 `min-h-[99px]`/`min-h-[71px]` 撑齐，改由 `items-stretch` 让左右两栏
 * 自然拉伸到同高；「使用范围」行不再用负外边距把分隔线延伸到按钮下方；「去使用」按钮不再固定
 * `w-[69px]`；「立即膨胀」按钮去掉了箭头贴图与非对称内边距。这些都是纯装饰性的布局细节，
 * 详见 rules.md 的决策记录。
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
  }
  const scopeDividerStyle: CSSProperties = {
    borderTopWidth: vars.size['0-5'],
    borderTopStyle: 'dashed',
    borderTopColor: vars.couponCard.divider,
  }

  return (
    <div {...markers} className={['relative flex w-full items-stretch overflow-hidden rounded-12', className].filter(Boolean).join(' ')} style={cardStyle}>
      <div className="relative flex shrink-0 flex-col items-center justify-center gap-3 px-9 py-15" style={amountPanelStyle}>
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
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-6 py-15">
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
          {scope && (
            <div
              role="button"
              onClick={onScopePress}
              className={['flex items-end gap-3 py-6 text-tertiary', onScopePress && 'cursor-pointer'].filter(Boolean).join(' ')}
              style={scopeDividerStyle}
            >
              <p className="min-w-0 flex-1 truncate type-paragraph-11">{scope}</p>
              <Icon name="Down 2" size={12} />
            </div>
          )}
        </div>
        {hasButton && (
          <div role="button" onClick={onButtonPress} className={['flex shrink-0', onButtonPress && 'cursor-pointer'].filter(Boolean).join(' ')}>
            <ButtonContent button={button} theme={theme} />
          </div>
        )}
      </div>
    </div>
  )
}
