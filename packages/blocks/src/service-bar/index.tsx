import type { CSSProperties, ReactNode } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import type { IconName } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { serviceBarDef } from './service-bar.contract.js'

const ICON: Record<'scale' | 'shield', IconName> = { scale: 'Balance', shield: 'Shield 1' }
const hairline = (color: string): CSSProperties => ({ borderWidth: vars.size['0-5'], borderStyle: 'solid', borderColor: color })

/** 资质/服务行的白底描边小标签：16px 绿色图标 + 12/14 常规文字 */
function Chip({ label, icon }: { label: string; icon: IconName }) {
  return (
    <span
      className="type-standard-12 flex shrink-0 items-center gap-1 rounded-2 bg-card pr-4 pl-2 whitespace-nowrap text-primary"
      style={{ height: vars.size['18'], ...hairline(vars.color.border.default) }}
    >
      <Icon name={icon} size={16} className="icon-brand" />
      {label}
    </span>
  )
}

function Row({ title, children, showArrow = true }: { title: string; children: ReactNode; showArrow?: boolean }) {
  return (
    <div className="flex h-36 items-center gap-24">
      <span className="type-standard-14 w-28 shrink-0 whitespace-nowrap text-secondary">{title}</span>
      <div className="flex min-w-0 flex-1 items-center">
        <div className="flex min-w-0 flex-1 items-center gap-6 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {children}
        </div>
        {showArrow && <Icon name="Right 2" size={16} className="icon-tertiary" />}
      </div>
    </div>
  )
}

export const serviceBarBlock = defineBlock({
  ...serviceBarDef,
  render: (props, ctx) => {
    // final-fix D4：press 未绑定时整卡不可交互（P1-R11），做法与 PromoBar 一致
    const press = ctx.handler('press')
    return (
      <OptionalPressable onPress={press && (() => press())} className="mx-page-gutter mt-page-gutter flex flex-col rounded-card bg-card p-card-padding">
        <Row title="配送" showArrow={false}>
          <span
            className="type-standard-11 flex shrink-0 items-center rounded-2 px-3 whitespace-nowrap"
            style={{ height: vars.size['16'], background: vars.serviceBar.deliveryBadgeBg, color: vars.serviceBar.deliveryBadgeText, ...hairline(vars.serviceBar.deliveryBadgeBorder) }}
          >
            {props.deliveryLabel}
          </span>
          <span className="type-standard-14 whitespace-nowrap text-primary">{props.deliveryText}</span>
        </Row>
        <Row title="资质">
          {props.qualifications.map((q, i) => (
            <Chip key={`${q}-${i}`} label={q} icon="Check 2" />
          ))}
        </Row>
        <Row title="服务">
          {props.services.map((s, i) => (
            <Chip key={`${s.label}-${i}`} label={s.label} icon={ICON[s.icon]} />
          ))}
        </Row>
      </OptionalPressable>
    )
  },
})
