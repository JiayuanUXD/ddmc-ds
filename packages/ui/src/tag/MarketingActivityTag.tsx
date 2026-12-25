import { vars } from '@ddmc-ds/tokens'

import { componentMarkers } from '../contract/index.js'
import { tagMeta } from './tag.meta.js'

const markers = componentMarkers(tagMeta)

export interface MarketingActivityTagProps {
  variant: 'discount' | 'offer' | 'member'
  children: string
}

export function MarketingActivityTag({ variant, children }: MarketingActivityTagProps) {
  const member = variant === 'member'
  return (
    <span {...markers} data-marketing-tag={variant} style={{
      display: 'inline-flex', alignItems: 'stretch', verticalAlign: 'middle', overflow: 'hidden',
      height: vars.size['16'], borderRadius: vars.radius['3'], whiteSpace: 'nowrap',
      font: vars.text.standard['10'], background: vars.color.bg.card,
      color: member ? vars.promoBar.goldChipText : vars.color.price.default,
      boxShadow: `inset 0 0 0 ${vars.size['0-5']} ${member ? vars.promoBar.goldChipBorder : vars.color.status.errorBorder}`,
    }}>
      {variant !== 'offer' && (
        <span style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: vars.size['16'],
          color: vars.color.text.inverse, background: member ? vars.gradient.memberGreen : vars.color.price.default,
        }}>
          {member ? (
            <svg aria-label="绿卡会员" role="img" viewBox="0 0 24 24" style={{width: vars.size['12'], height: vars.size['12']}}>
              <path fill={vars.profileHeader.statusColor} d="M1 7l6 2 5-6 5 6 6-2-2 13H3z"/>
              <path fill={vars.color.member.default} d="M7 11h3l2 4 4-5h3l-7 9h-2z"/>
            </svg>
          ) : '折'}
        </span>
      )}
      <span style={{display: 'inline-flex', alignItems: 'center', paddingInline: vars.space['3']}}>{children}</span>
    </span>
  )
}
