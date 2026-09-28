import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { quantityControlMeta } from './quantity-control.meta.js'

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const quantityControlOnChangePayload = z.object({ value: z.number().meta({ label: '变化后的数量' }) })

export const quantityControlContract = defineContract({
  ...quantityControlMeta,
  label: '加减号',
  layer: 'ui',
  status: 'stable',
  summary: '购物车内已加购商品的数量调整控件，固定 69×22px',
  source: 'packages/ui/src/quantity-control',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '14475:13875' },
  props: z.object({
    value: z.number().optional().meta({
      label: '数量（受控）',
      description: '受控用法：传入后组件不再维护内部状态，展示与增减都以这个值为准，钳制到 [min, max] 区间；需配合 onChange 使用',
    }),
    defaultValue: z.number().optional().meta({
      label: '默认数量（非受控）',
      description: '非受控用法：仅用于首次渲染的初始值，默认取 min（通常是 1）；传入 value 后这个字段被忽略',
    }),
    min: z.number().optional().meta({
      label: '最小值',
      description: '默认 1（ddds「购物车最少 1 件」）；到达这个值时减号禁用，不会触发 onChange，也不会变成删除态（ddds 没有实现删除态，见 rules.md）',
    }),
    max: z.number().optional().meta({
      label: '最大值',
      description: '默认 999（ddds「数量最多 +999」）；到达这个值时加号变灰禁用，不会触发 onChange',
    }),
    step: z.number().optional().meta({
      label: '步长',
      description: '每次点击加/减号变化的数量，默认 1（ddds 没有长按连加，每次点击仅 ±1，见 rules.md）',
    }),
    itemLabel: z.string().optional().meta({
      label: '条目上下文',
      description: '可选，让减/加号的无障碍名称带上下文，如"有机鸡蛋"→"减少有机鸡蛋数量"；不传时是"减少"/"增加"',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '数量变化回调',
      description: '点击加/减号使数量发生真实变化时触发（到达边界时不触发）；对象参数 onChange({ value })',
      payload: quantityControlOnChangePayload,
    },
  ],
  variants: [
    { name: 'default', label: '默认（数量 3）', props: { value: 3 } },
    { name: 'min-reached', label: '已到最小值（减号禁用）', props: { value: 1, min: 1 } },
    { name: 'max-reached', label: '已到最大值（加号禁用，三位数不撑开宽度）', props: { value: 999, max: 999 } },
  ],
  states: [
    { name: 'default', label: '默认' },
    { name: 'min-reached', label: '已到最小值' },
    { name: 'max-reached', label: '已到最大值' },
  ],
})
