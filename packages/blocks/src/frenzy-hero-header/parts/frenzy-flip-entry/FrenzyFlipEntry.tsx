import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyFlipEntryMeta } from './frenzy-flip-entry.meta.js'
import radish from './assets/radish.png'
export interface FrenzyFlipEntryProps {
 message?: string
 remainingSeconds?: number
 taskProgress?: number
 actionText?: string
 onActivityPress?: () => void
}
/** 文案与业务状态由页面传入，不自行计时或扣减翻牌次数。 */
export function FrenzyFlipEntry({ message = '没有次数了，去做任务赚次数吧', actionText = '查看活动', remainingSeconds, taskProgress = 0, onActivityPress }: FrenzyFlipEntryProps) {
 const progressPercent = Math.min(1, Math.max(0, taskProgress)) * 100
 return <div {...componentMarkers(frenzyFlipEntryMeta)} style={{ width: `var(--frenzy-flip-width, ${vars.frenzySection.width})`, maxWidth: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: vars.space['6'], padding: `${vars.space['4']} ${vars.space['5']} ${vars.space['4']} ${vars.space['9']}`, borderRadius: vars.radius.card, background: vars.frenzyChrome.entryBg }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['6'], minWidth: 0 }}><img src={radish} alt="" style={{ display: 'block', flexShrink: 0 }} />{remainingSeconds === undefined ? <span style={{ font: vars.text.standard['14'], color: vars.color.text.primary }}>{message}</span> : <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: vars.space['4'] }}>
   <span style={{ font: vars.text.standard['14'], color: vars.frenzyChrome.taskText, whiteSpace: 'nowrap' }}>还需浏览 <span style={{ color: vars.frenzyChrome.taskHighlight }}>{Math.max(0, remainingSeconds)}秒</span> 即可翻牌</span>
   <div role="progressbar" aria-label="浏览任务进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressPercent)} style={{ width: vars.frenzyChrome.taskWidth, maxWidth: '100%', height: vars.size['3'], background: vars.frenzyChrome.taskTrack, borderRadius: vars.radius.full, overflow: 'hidden' }}><div style={{ width: `${progressPercent}%`, height: '100%', background: vars.color.price.default, borderRadius: vars.radius.full }} /></div>
  </div>}</div>
  <OptionalPressable onPress={onActivityPress} className="hit-area-min-y before:translate-y-6 relative" style={{ flexShrink: 0, borderRadius: vars.radius.full, backgroundImage: vars.frenzyChrome.buttonBg, color: vars.color.text.inverse, padding: `${vars.space['5']} ${vars.space['9']}`, font: vars.button.labelMd }}>{actionText}</OptionalPressable>
 </div>
}
