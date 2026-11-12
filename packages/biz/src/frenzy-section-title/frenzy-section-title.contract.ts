import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { frenzySectionTitleMeta } from './frenzy-section-title.meta.js'
export const frenzySectionTitleContract = defineContract({
 ...frenzySectionTitleMeta, label: '疯抢区块标题', layer: 'biz', status: 'draft',
 summary: '省心价字形标题、营销标签和查看全部入口，可在楼层中复用', source: 'packages/biz/src/frenzy-section-title',
 figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4110:31335' },
 props: z.object({
 title: z.string().default('省心价').meta({ label: '标题' }),
 badge: z.string().optional().meta({ label: '标题旁营销标签' }),
 moreText: z.string().default('查看全部').meta({ label: '更多入口文案' }),
}),
 callbacks: [{ name: 'onMorePress', label: '查看全部' }],
 variants: [{ name: 'default', label: '省心价标题', props: { title: '省心价', badge: '省心价 闭眼买' } }],
})
