import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { selectButtonMeta } from './select-button.meta.js'

const THEMES = ['default', 'green-card'] as const

const optionSchema = z.object({
  value: z.string().meta({ label: '选项值' }),
  label: z.string().meta({ label: '选项文案' }),
  subtitle: z.string().optional().meta({ label: '副标题' }),
  tag: z.string().optional().meta({ label: '标签文案' }),
  disabled: z.boolean().optional().meta({ label: '禁用（不可选）' }),
})

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const selectButtonOnChangePayload = z.object({ value: z.string().meta({ label: '选中的值' }) })

const BASE_OPTIONS = [
  { value: 'a', label: '选项一' },
  { value: 'b', label: '选项二' },
  { value: 'c', label: '选项三' },
]

const ADDRESS_OPTIONS = [
  { value: 'home', label: '张三丨138****0000', subtitle: '上海市浦东新区xx路xx弄xx号' },
  { value: 'company', label: '李四丨139****0000', subtitle: '上海市黄浦区xx路xx号xx楼' },
]

const SLOT_OPTIONS = [
  { value: 'slot-1', label: '今天 10:00-11:00', tag: '最快' },
  { value: 'slot-2', label: '今天 14:00-15:00' },
  { value: 'slot-3', label: '明天 09:00-10:00', disabled: true },
]

export const selectButtonContract = defineContract({
  ...selectButtonMeta,
  label: '选择按钮',
  layer: 'ui',
  status: 'stable',
  summary: '互斥单选场景的可访问选项组（地址、配送时段、规格），组内方向键导航',
  source: 'packages/ui/src/select-button',
  props: z.object({
    options: z.array(optionSchema).meta({ label: '选项列表' }),
    value: z.string().optional().meta({
      label: '选中值（受控）',
      description: '受控用法：传入后组件不再维护内部选中状态，以这个值为准；需配合 onChange 使用',
    }),
    defaultValue: z.string().optional().meta({
      label: '默认选中值（非受控）',
      description: '非受控用法：仅用于首次渲染的初始选中项；不传表示初始未选中（ddds「未选中」状态）；传入 value 后这个字段被忽略',
    }),
    type: z.enum(THEMES).optional().meta({
      label: '类型',
      description: 'Figma variant「类型」（旧仓库 选择按钮.tsx 的圆点主题）：default=默认绿色（默认），green-card=绿卡会员金色；整组统一取值，不支持单个选项单独换主题',
    }),
    disabled: z.boolean().optional().meta({
      label: '整组禁用',
      description: '整组禁用：任何选项都不可点击、不触发 onChange；与单个选项自己的 disabled（ddds「不可选」状态，如已售罄规格、不支持的配送时段）相互独立，可以同时成立',
    }),
    'aria-label': z.string().meta({
      label: '无障碍名称',
      description: '整组的无障碍名称（如"选择收货地址"），供屏幕阅读器朗读这是一个什么单选组；必须传（无名称的单选组是可访问性缺陷）',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '选中项变化回调',
      description:
        '点击、方向键移动或聚焦后按 Space 使选中项发生真实变化时触发（选中已选中的项、点击某个选项自己的 disabled、整组 disabled 时都不触发）；以 onChange({ value }) 的形式调用（对象参数，不是位置参数）',
      payload: selectButtonOnChangePayload,
    },
  ],
  variants: [
    { name: 'unselected', label: '未选中', props: { options: BASE_OPTIONS, 'aria-label': '示例选择组' } },
    { name: 'selected', label: '已选中', props: { options: BASE_OPTIONS, value: 'b', 'aria-label': '示例选择组' } },
    {
      name: 'disabled',
      label: '含禁用选项',
      props: { options: [BASE_OPTIONS[0], { ...BASE_OPTIONS[1], disabled: true }, BASE_OPTIONS[2]], value: 'a', 'aria-label': '示例选择组' },
    },
    { name: 'group-disabled', label: '整组禁用', props: { options: BASE_OPTIONS, value: 'a', disabled: true, 'aria-label': '示例选择组' } },
    { name: 'with-subtitle', label: '带副标题（收货地址）', props: { options: ADDRESS_OPTIONS, value: 'home', 'aria-label': '选择收货地址' } },
    { name: 'with-tag', label: '带标签（配送时段）', props: { options: SLOT_OPTIONS, value: 'slot-1', 'aria-label': '选择配送时段' } },
    { name: 'green-card', label: '绿卡主题', props: { options: BASE_OPTIONS, value: 'a', type: 'green-card', 'aria-label': '会员专享配送时段' } },
  ],
  states: [
    { name: 'unselected', label: '未选中' },
    { name: 'selected', label: '已选中' },
    { name: 'disabled', label: '含禁用选项' },
  ],
})
