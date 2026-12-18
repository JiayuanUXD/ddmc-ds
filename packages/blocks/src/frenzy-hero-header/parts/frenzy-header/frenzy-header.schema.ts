import { z } from 'zod'
import { badgeDataSchema, defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyHeaderMeta } from './frenzy-header.meta.js'
export const frenzyHeaderContract = defineContract({
 ...frenzyHeaderMeta, label: '疯抢标题栏', layer: 'biz', status: 'draft', summary: '频道品牌导航，提供返回、购物车、分享和更多入口', source: 'packages/blocks/src/frenzy-hero-header/parts/frenzy-header',
 figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4370:33654' },
 props: z.object({ badge: badgeDataSchema.optional().meta({ label: '购物车数量角标' }) }), callbacks: [{ name: 'onBackPress', label: '返回' }, { name: 'onCartPress', label: '购物车' }, { name: 'onSharePress', label: '分享' }, { name: 'onMorePress', label: '更多' }],
 variants: [{ name: 'default', label: '疯抢标题栏', props: {} }], states: [{ name: 'interactive', label: '可交互与数量角标' }],
})
