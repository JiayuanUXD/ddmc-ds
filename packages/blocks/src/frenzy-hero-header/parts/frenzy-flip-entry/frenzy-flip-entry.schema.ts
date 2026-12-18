import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyFlipEntryMeta } from './frenzy-flip-entry.meta.js'
export const frenzyFlipEntryContract = defineContract({
 ...frenzyFlipEntryMeta, label: '疯抢翻牌入口', layer: 'biz', status: 'draft', summary: '萝卜图标、业务提示文案与查看活动按钮', source: 'packages/blocks/src/frenzy-hero-header/parts/frenzy-flip-entry',
 figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4371:33717' },
 props: z.object({ remainingSeconds: z.number().nonnegative().optional().meta({ label: '浏览任务剩余秒数' }), taskProgress: z.number().min(0).max(1).default(0).meta({ label: '浏览任务进度' }), message: z.string().default('没有次数了，去做任务赚次数吧').meta({ label: '翻牌业务提示文案' }), actionText: z.string().default('查看活动').meta({ label: '活动入口文案' }) }), callbacks: [{ name: 'onActivityPress', label: '查看活动' }],
 variants: [{ name: 'default', label: '疯抢翻牌入口', props: {} }], states: [{ name: 'browsing', label: '浏览任务进度' }, { name: 'interactive', label: '活动入口回调' }],
})
