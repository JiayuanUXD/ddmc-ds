import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyCountdownMeta } from './frenzy-countdown.meta.js'
export const frenzyCountdownContract = defineContract({
  ...frenzyCountdownMeta, label: '新版疯抢倒计时', layer: 'biz', status: 'draft',
  summary: '疯抢秒杀楼层的三段倒计时，秒数带一位小数，由页面统一传入剩余毫秒',
  source: 'packages/biz/src/frenzy-countdown',
  figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '3373:32349' },
  props: z.object({ remainingMilliseconds: z.number().finite().meta({ label: '剩余毫秒', description: '负值按零展示；超过99小时限制小时为99；不自行计时' }) }),
  variants: [{ name: 'default', label: '场次进行中', props: { remainingMilliseconds: 17126400 } }],
  states: [{ name: 'default', label: '剩余时间' }, { name: 'expired', label: '到期归零' }],
})
