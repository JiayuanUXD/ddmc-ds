import { z } from 'zod'
import { blockDef } from '../define.js'

const filterTagSchema = z.object({
  id: z.string().meta({ label: '筛选项 ID' }),
  label: z.string().meta({ label: '筛选项文案' }),
  count: z.string().optional().meta({ label: '数量角标（如 200 / 5000+）' }),
})

export const reviewFilterHeaderProps = z.object({
  title: z.string().default('商品评价').meta({ label: '页面标题' }),
  activeFilter: z.string().default('all').meta({ label: '当前选中的筛选项 ID' }),
  filters: z.array(filterTagSchema).meta({ label: '评价筛选标签列表' }),
})

export const reviewFilterHeaderDef = blockDef({
  name: 'ReviewFilterHeader',
  label: '商品评价页头与筛选',
  version: '1.0.0',
  status: 'draft',
  summary: '商品评价页顶部导航栏与多行标签筛选条，支持按综合、有图、好评及高频评价词切换',
  source: 'packages/blocks/src/review-filter-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:150505' },
  props: reviewFilterHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'filterChange', label: '切换评价筛选', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（综合）',
      props: {
        title: '商品评价',
        activeFilter: 'all',
        filters: [
          { id: 'all', label: '综合' },
          { id: 'with-photo', label: '有图' },
          { id: 'latest', label: '最新' },
          { id: 'good', label: '好评' },
          { id: 'mine', label: '我的' },
          { id: 'tasty', label: '味道不错', count: '2' },
          { id: 'size', label: '大小适宜', count: '200' },
          { id: 'clean', label: '干净整洁', count: '5000+' },
          { id: 'flavor', label: '口味满意', count: '20' },
        ],
      },
    },
    {
      // 空态：没有筛选项（`filters` 允许为空数组）
      name: 'empty',
      label: '空筛选栏（空态）',
      props: { title: '商品评价', activeFilter: 'all', filters: [] },
    },
    {
      // 边界：只有一个筛选项（真实数据 `product-reviews.filters` 的第一项）
      name: 'single-filter',
      label: '单个筛选项',
      props: { title: '商品评价', activeFilter: 'all', filters: [{ id: 'all', label: '综合' }] },
    },
    {
      // 多状态：只有带数量的标签筛选（真实数据 `product-reviews.filters` 里带 count 的四项）
      name: 'with-counts',
      label: '仅带数量的标签筛选',
      props: {
        title: '商品评价',
        activeFilter: 'tasty',
        filters: [
          { id: 'tasty', label: '味道不错', count: '2' },
          { id: 'size', label: '大小适宜', count: '200' },
          { id: 'clean', label: '干净整洁', count: '5000+' },
          { id: 'flavor', label: '口味满意', count: '20' },
        ],
      },
    },
  ],
})
