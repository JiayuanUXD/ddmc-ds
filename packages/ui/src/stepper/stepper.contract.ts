import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { stepperMeta } from './stepper.meta.js'

const SIZES = ['large', 'small', 'compact'] as const

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const stepperOnChangePayload = z.object({ value: z.number().meta({ label: '变化后的数量' }) })

export const stepperContract = defineContract({
  ...stepperMeta,
  label: '步进器',
  layer: 'ui',
  status: 'stable',
  summary: '通用、导购及购物车数量调整，支持边界状态与禁用',
  source: 'packages/ui/src/stepper',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '10:56427' },
  props: z.object({
    variant: z.enum(['default', 'shopping']).optional().meta({ label: '样式', description: 'default=通用大/小两型；shopping=导购链路加购后数量控件，按钮 22px、绿色减号描边与实心加号，导购与购物车共用；业务上限由 max 显式传入' }),
    size: z.enum(SIZES).optional().meta({
      label: '类型',
      description: 'Figma variant「类型」：large=大（自由浮动，间距充裕场景，默认），small=小（三格合一分段边框，紧凑列表/卡片内嵌）；compact=新版79宽固定数字格和原生数量输入；仅 default 变体生效',
    }),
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
      description: '默认 1；到达这个值时减号禁用（Figma「无法减少」状态）',
    }),
    max: z.number().optional().meta({
      label: '最大值',
      description:
        '默认无上限（设计上没有内置上限，见 rules.md，没有可参照的默认值依据）；传入后到达这个值时加号禁用（Figma「无法增加」状态），调用方应按业务库存/上限显式传入',
    }),
    step: z.number().optional().meta({
      label: '步长',
      description: '每次点击加/减号变化的数量，默认 1',
    }),
    disabled: z.boolean().optional().meta({
      label: '禁用',
      description: 'Figma「无法修改」状态：加减都禁用，用于只读展示，与到达 min/max 的单侧禁用相互独立（两者可以同时成立）',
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
      description: '点击加/减号使数量发生真实变化时触发（到达边界、禁用时不触发）；对象参数 onChange({ value })',
      payload: stepperOnChangePayload,
    },
  ],
  variants: [
    {name:'compact',label:'紧凑·新版购物车',props:{size:'compact',value:1}},
    {name:'compact-long',label:'紧凑·长数量',props:{size:'compact',value:12222}},
    {name:'compact-editing',label:'紧凑·点击数字输入',props:{size:'compact',value:122}},
    { name: 'shopping', label: '导购·加购后', props: { variant: 'shopping', value: 1, min: 0, max: 9 } },
    { name: 'shopping-flow', label: '导购·加购入口与步进器切换', props: { variant: 'shopping', value: 1, min: 0, max: 5 } },
    { name: 'default', label: '大·默认', props: { size: 'large', value: 5 } },
    { name: 'min-reached', label: '大·无法减少', props: { size: 'large', value: 1, min: 1 } },
    { name: 'max-reached', label: '大·无法增加', props: { size: 'large', value: 10, max: 10 } },
    { name: 'disabled', label: '大·禁用', props: { size: 'large', value: 3, disabled: true } },
    { name: 'small-default', label: '小·默认', props: { size: 'small', value: 5 } },
    { name: 'small-min-reached', label: '小·无法减少', props: { size: 'small', value: 1, min: 1 } },
    { name: 'small-max-reached', label: '小·无法增加', props: { size: 'small', value: 10, max: 10 } },
    { name: 'small-disabled', label: '小·禁用', props: { size: 'small', value: 3, disabled: true } },
  ],
  states: [
    { name: 'default', label: '默认' },
    { name: 'min-reached', label: '无法减少' },
    { name: 'max-reached', label: '无法增加' },
    { name: 'disabled', label: '禁用' },
  ],
})
