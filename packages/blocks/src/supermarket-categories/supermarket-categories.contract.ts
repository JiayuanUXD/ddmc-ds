import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const supermarketCategoriesProps = z.object({
  items: z
    .array(
      z.object({
        id: z.string().meta({ label: '分类 ID' }),
        name: z.string().meta({ label: '分类名称' }),
        image: z.string().meta({ label: '分类图片 URL' }),
      }),
    )
    .min(1)
    .max(10)
    .meta({ label: '分类图标', description: '每排 5 个，最多两排' }),
  activeId: z.string().meta({ label: '选中的分类 ID' }),
})

const demoItems = ['推荐', '饮品', '美酒', '零食', '速食', '洗护', '纸品', '日用品', '有机', '低GI'].map((name, index) => ({
  id: `c${index + 1}`,
  name,
  image: placeholderImage(name, 144, 144),
}))

export const supermarketCategoriesDef = blockDef({
  name: 'SupermarketCategories',
  label: '超市分类图标',
  version: '1.0.0',
  status: 'draft',
  summary: '两排圆形分类图标，选中项带橙色圆环与橙底文字；上沿叠在头图上',
  source: 'packages/blocks/src/supermarket-categories',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '27004:54913' },
  props: supermarketCategoriesProps,
  slots: ['content'],
  events: [{ name: 'select', label: '选择分类', payload: z.object({ id: z.string() }) }],
  variants: [
    { name: 'default', label: '两排十个', props: { items: demoItems, activeId: 'c1' } },
    { name: 'one-row', label: '一排五个', props: { items: demoItems.slice(0, 5), activeId: 'c2' } },
  ],
})
