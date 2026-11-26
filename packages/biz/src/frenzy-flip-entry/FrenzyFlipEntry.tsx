import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyFlipEntryMeta } from './frenzy-flip-entry.meta.js'
import radish from './assets/radish.png'
export interface FrenzyFlipEntryProps {
 message?: string
 actionText?: string
 onActivityPress?: () => void
}
/** 文案与业务状态由页面传入，不自行计时或扣减翻牌次数。 */
export function FrenzyFlipEntry({ message = '没有次数了，去做任务赚次数吧', actionText = '查看活动', onActivityPress }: FrenzyFlipEntryProps) {
 return <div {...componentMarkers(frenzyFlipEntryMeta)} style={{ width: vars.frenzySection.width, maxWidth: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: vars.space['6'], padding: `${vars.space['4']} ${vars.space['5']} ${vars.space['4']} ${vars.space['9']}`, borderRadius: vars.radius.card, background: vars.frenzyChrome.entryBg }}>
  <div style={{ display: 'flex', alignItems: 'center', gap: vars.space['6'], minWidth: 0 }}><img src={radish} alt="" style={{ display: 'block', flexShrink: 0 }} /><span style={{ font: vars.text.standard['14'], color: vars.color.text.primary }}>{message}</span></div>
  <OptionalPressable onPress={onActivityPress} className="hit-area-min-y" style={{ flexShrink: 0, borderRadius: vars.radius.full, backgroundImage: vars.frenzyChrome.buttonBg, color: vars.color.text.inverse, padding: `${vars.space['5']} ${vars.space['9']}`, font: vars.button.labelMd }}>{actionText}</OptionalPressable>
 </div>
}
