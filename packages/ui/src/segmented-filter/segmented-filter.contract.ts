import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { segmentedFilterMeta } from './segmented-filter.meta.js'

const ORDERS = ['default', 'ascending', 'descending'] as const

const segmentedFilterItemSchema = z.object({
  key: z.string().meta({ label: '标识', description: '传给 onChange 回调，用于识别点击的是哪一项；也是 value/defaultValue.key 比对的依据' }),
  label: z.string().meta({ label: '文案' }),
  sortable: z.boolean().optional().meta({
    label: '可排序',
    description:
      'true 时，这一项被选中后再次点击会在 default（默认）→ascending（升序）→descending（降序）→ascending（升序） 之间循环切换，并显示方向箭头；不传或 false 时点击只切换选中项，不显示箭头',
  }),
})

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数；也是 value/defaultValue 的形状 */
export const segmentedFilterValueSchema = z.object({
  key: z.string().meta({ label: '选中项标识' }),
  order: z.enum(ORDERS).meta({
    label: '排序方向',
    description: 'default=默认（未排序）、ascending=升序、descending=降序；只有 sortable 的选中项才有意义，其它项恒为 default',
  }),
})

export const segmentedFilterContract = defineContract({
  ...segmentedFilterMeta,
  label: '分段筛选器',
  layer: 'ui',
  status: 'stable',
  summary: '列表页顶部的多维度筛选/排序条，等宽分段；可排序项首次点击进入升序，之后升序/降序交替，显示方向箭头',
  source: 'packages/ui/src/segmented-filter',
  props: z.object({
    appearance:z.enum(['default','search','search-overlay','search-overlay-inverse']).optional().meta({label:'外观',description:'search使用原稿36px视觉高度，热区仍44px；状态与键盘沿用现有规则'}),
    items: z.array(segmentedFilterItemSchema).meta({ label: '筛选项列表' }),
    value: segmentedFilterValueSchema.optional().meta({
      label: '当前选中（受控）',
      description: '受控用法：传入后组件不再维护内部状态，以它为准；需配合 onChange 使用',
    }),
    defaultValue: segmentedFilterValueSchema.optional().meta({
      label: '默认选中（非受控）',
      description: '非受控用法：仅用于首次渲染；不传表示初始未选中任何项',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '切换回调',
      description:
        '点击某一项触发：不是当前选中项时，可排序项进入 ascending，普通项复位为 default；是当前选中项且 sortable 时，在 default→ascending→descending→ascending 之间循环；是当前选中项但不 sortable 时不触发。可选，不传时仍可通过 defaultValue 切换（非受控）',
      payload: segmentedFilterValueSchema,
    },
  ],
  // Track E（PARK-2，final-review.md）：3 个既有 variants 没有覆盖"可排序项被选中、但还没点第二次
  states: [{ name: 'selected-sortable-default', label: '选中且可排序·未排序（箭头未激活）' }],
  variants: [
{name:'search',label:'搜索原稿 · search',props:{"appearance": "search", "items": [{"key": "relevance", "label": "综合"}, {"key": "sales", "label": "销量"}, {"key": "price", "label": "价格", "sortable": true}], "defaultValue": {"key": "relevance", "order": "default"}}},
    {
      name: 'default',
      label: '默认（综合排序，未排序）',
      props: {
        items: [
          { key: 'default', label: '综合' },
          { key: 'price', label: '价格', sortable: true },
          { key: 'sales', label: '销量', sortable: true },
        ],
        defaultValue: { key: 'default', order: 'default' },
      },
    },
    {
      name: 'ascending',
      label: '升序（价格）',
      props: {
        items: [
          { key: 'default', label: '综合' },
          { key: 'price', label: '价格', sortable: true },
          { key: 'sales', label: '销量', sortable: true },
        ],
        defaultValue: { key: 'price', order: 'ascending' },
      },
    },
    {
      name: 'descending',
      label: '降序（价格）',
      props: {
        items: [
          { key: 'default', label: '综合' },
          { key: 'price', label: '价格', sortable: true },
          { key: 'sales', label: '销量', sortable: true },
        ],
        defaultValue: { key: 'price', order: 'descending' },
      },
    },
  ],
})
