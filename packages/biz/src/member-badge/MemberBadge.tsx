import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { memberBadgeMeta } from './member-badge.meta.js'
import icon from './assets/badge.svg'
import pillBg from './assets/pill-bg.svg'

export interface MemberBadgeProps {
  /** 会员等级或年限文案，如 "3年"、"1年"、"绿卡" */
  level?: string
  /** 点击回调；缺省时渲染为不可交互元素 */
  onPress?: () => void
  className?: string
  style?: CSSProperties
}

const markers = componentMarkers(memberBadgeMeta)

/**
 * 会员标识：用于评价卡片、个人中心、会员专区展示会员年限与等级。
 * 图标尺寸 16×16，胶囊高度 9px，金色底配会员深绿文字（见 rules.md）。
 */
export function MemberBadge({ level = '3年', onPress, className, style }: MemberBadgeProps) {
  const [, number = '', unit = level] = level.match(/^(\d*)(.*)$/) ?? []

  return (
    <span {...markers} className="inline-flex shrink-0">
      <OptionalPressable
        onPress={onPress}
        className={['hit-area-min-y relative inline-flex shrink-0 items-center overflow-visible text-center', className].filter(Boolean).join(' ')}
        style={{
          gap: vars.memberBadge.iconGap,
          ...style,
        }}
      >
        <img
          src={icon}
          alt=""
          aria-hidden="true"
          className="pointer-events-none shrink-0"
          style={{ width: vars.size.icon['16'], height: vars.size.icon['16'] }}
        />
        <span
          className="inline-flex shrink-0 items-center whitespace-nowrap"
          style={{
            height: vars.size['9'],
            paddingTop: 0,
            paddingRight: vars.space['1'],
            paddingBottom: 0,
            paddingLeft: vars.space['3'],
            backgroundImage: `url("${pillBg}")`,
            backgroundSize: '100% 100%',
            backgroundRepeat: 'no-repeat',
            color: vars.color.member.default,
          }}
        >
          {number && (
            <span style={{ font: vars.memberBadge.numberText }}>
              {number}
            </span>
          )}
          <span style={{ font: vars.memberBadge.unitText }}>
            {unit}
          </span>
        </span>
      </OptionalPressable>
    </span>
  )
}
