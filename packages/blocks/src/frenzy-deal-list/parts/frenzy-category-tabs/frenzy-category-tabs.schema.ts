import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { frenzyCategoryTabsMeta } from './frenzy-category-tabs.meta.js'
export const frenzyCategoryTabsContract = defineContract({
 ...frenzyCategoryTabsMeta, label: '疯抢可展开分类', layer: 'biz', status: 'draft',
 summary: '横向分类导航，展开为三列分类面板；支持关闭、遮罩、Escape 和焦点返回', source: 'packages/blocks/src/frenzy-deal-list/parts/frenzy-category-tabs',
 figma: { file: 'qnVwwUMzep6qH9JTRcfC4m', node: '4110:31385' },
 props: z.object({
 items: z.array(z.object({ key: z.string().meta({ label: '分类标识' }), label: z.string().meta({ label: '分类名称' }) }).meta({ label: '分类项' })).min(1).meta({ label: '分类列表' }),
 value: z.string().optional().meta({ label: '受控选中分类' }),
 defaultValue: z.string().optional().meta({ label: '默认选中分类' }),
 defaultExpanded: z.boolean().default(false).meta({ label: '默认展开全部分类' }),
}),
 callbacks: [{ name: 'onChange', label: '切换分类', payload: z.object({ key: z.string().meta({ label: '分类标识' }) }) }],
 variants: [{ name: 'default', label: '折叠分类', props: { items: [{ key: 'recommend', label: '推荐' }, { key: 'fruit', label: '水果鲜花' }, { key: 'vegetable', label: '蔬菜豆制品' }] } }, { name: 'expanded', label: '展开全部分类', props: { items: [{ key: 'recommend', label: '推荐' }, { key: 'fruit', label: '水果鲜花' }, { key: 'vegetable', label: '蔬菜豆制品' }], defaultExpanded: true } }],
})
