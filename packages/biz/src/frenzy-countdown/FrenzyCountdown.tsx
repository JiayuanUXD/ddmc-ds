import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyCountdownMeta } from './frenzy-countdown.meta.js'

export interface FrenzyCountdownProps { remainingMilliseconds: number }
/** 受控展示；时间来源和到期动作由页面负责，避免多个组件自行计时漂移。 */
export function FrenzyCountdown({ remainingMilliseconds }: FrenzyCountdownProps) {
  const remaining = Number.isFinite(remainingMilliseconds) ? Math.max(0, remainingMilliseconds) : 0
  const hours = Math.min(99, Math.floor(remaining / 3600000))
  const minutes = Math.floor(remaining / 60000) % 60
  const seconds = Math.floor(remaining / 1000) % 60
  const tenth = Math.floor(remaining / 100) % 10
  const pad = (value: number) => String(value).padStart(2, '0')
  const parts = [pad(hours), pad(minutes), `${pad(seconds)}.${tenth}`]
  return <span {...componentMarkers(frenzyCountdownMeta)} role="timer" aria-live="off"
    aria-label={`剩余${hours}小时${minutes}分钟${seconds}秒`}
    style={{ display: 'inline-flex', alignItems: 'center', font: vars.frenzyCountdown.digitText }}>
    {parts.map((part, index) => {
      const last = index === parts.length - 1
      return <span key={index} aria-hidden style={{ display: 'inline-flex', alignItems: 'center' }}>
      {index > 0 && <span style={{ width: vars.size['9'], color: `var(--frenzy-countdown-separator, ${vars.color.price.default})`, textAlign: 'center' }}>:</span>}
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: last ? vars.size['24'] : vars.size['16'], height: vars.size['14'],
        borderRadius: vars.radius['3'], background: `var(--frenzy-countdown-bg, ${vars.color.price.default})`,
        color: vars.color.text.inverse, fontVariantNumeric: 'tabular-nums' }}>{part}</span>
    </span>})}
  </span>
}
