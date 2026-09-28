import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const TRAILING = ['default', 'button', 'switch', 'select-button'] as const
const RADIO_STATES = ['unselected', 'selected', 'disabled'] as const
const RADIO_THEMES = ['default', 'green-card'] as const

/** CONVENTIONS.md §1：onSwitchChange 的载荷，对象参数，不是位置参数 */
export const cellOnSwitchChangePayload = z.object({ checked: z.boolean().meta({ label: '切换后的新状态' }) })

export const cellContract = defineContract({
  name: 'Cell',
  label: '列表行',
  layer: 'ui',
  version: '1.0.0',
  status: 'draft',
  summary: '通用设置/信息列表行（地址列表、订单条目、设置项）',
  source: 'packages/ui/src/cell',
  props: z.object({
    avatar: z.boolean().optional().meta({ label: '显示头像', description: '对应 ddds showAvatar' }),
    avatarSrc: z.string().optional().meta({ label: '头像图片', description: '不传时显示占位背景' }),
    title: z.string().meta({ label: '主标题' }),
    infoIcon: z.boolean().optional().meta({ label: '显示说明图标', description: '主标题后的信息图标，对应 ddds showInfo' }),
    subtitle: z.string().optional().meta({ label: '副标题', description: '主标题同行展示' }),
    description: z.string().optional().meta({ label: '说明文案', description: '独立一行展示' }),
    trailing: z.enum(TRAILING).optional().meta({
      label: '右侧类型',
      description:
        'default=文字+箭头（原「默认」），button=按钮（原「按钮」），switch=开关，select-button=单选按钮；默认 default。开关/单选按钮依赖的 Switch/SelectButtonOption 已在 Task 7 落地，Task 14 补齐这两种右侧类型（ddds GroupedRow 的「活动条」左侧类型仍不在范围内，见 rules.md）',
    }),
    trailingText: z.string().optional().meta({ label: '右副信息', description: '仅 trailing=default 时展示，对应 ddds 右副信息' }),
    trailingTitle: z.string().optional().meta({ label: '右标题', description: '仅 trailing=default 时展示' }),
    trailingDescription: z.string().optional().meta({ label: '右说明文案', description: '仅 trailing=default 时展示' }),
    showArrow: z.boolean().optional().meta({ label: '显示箭头', description: '仅 trailing=default 时生效，默认 true' }),
    buttonText: z.string().optional().meta({ label: '按钮文案', description: '仅 trailing=button 时使用' }),
    switchChecked: z.boolean().optional().meta({
      label: '开关选中态',
      description: '仅 trailing=switch 时使用，受控，默认 false；需配合 onSwitchChange 使用，对应 ddds GroupedRow 的 开关Active',
    }),
    radioState: z.enum(RADIO_STATES).optional().meta({
      label: '单选按钮状态',
      description: '仅 trailing=select-button 时使用：unselected=未选中（默认）、selected=已选中、disabled=不可选；对应 ddds GroupedRow 的 单选状态',
    }),
    radioTheme: z.enum(RADIO_THEMES).optional().meta({
      label: '单选按钮类型',
      description: '仅 trailing=select-button 时使用：default=默认绿色（默认），green-card=绿卡会员金色；对应 ddds GroupedRow 的 单选类型',
    }),
  }),
  callbacks: [
    { name: 'onButtonPress', label: '按钮点击回调', description: '仅 trailing=button 时可能触发；整行同时有 onPress 时按钮降级为视觉标签，这个回调不会被调用（见 rules.md「Cell 交互结构」）' },
    {
      name: 'onSwitchChange',
      label: '开关切换回调',
      description: '仅 trailing=switch 时触发，对象参数 onSwitchChange({ checked })，对应 ddds 的 on开关Change',
      payload: cellOnSwitchChangePayload,
    },
    { name: 'onRadioPress', label: '单选按钮点击回调', description: '仅 trailing=select-button 时触发，radioState=disabled 时不触发，对应 ddds 的 on单选Click' },
    { name: 'onPress', label: '整行点击回调', description: 'trailing 是 switch/select-button 时不生效（那个控件自己是整行唯一的交互元素），其余情况下整行是唯一的交互元素时触发' },
  ],
  variants: [
    { name: 'default', label: '默认（文字+箭头）', props: { title: '家', subtitle: '收货地址', showArrow: true } },
    { name: 'button', label: '按钮', props: { title: '联系不上时允许放门口', trailing: 'button', buttonText: '设置' } },
    { name: 'avatar', label: '带头像', props: { title: '张三', avatar: true } },
    { name: 'switch', label: '开关', props: { title: '联系不上时允许放门口', trailing: 'switch', switchChecked: true } },
    { name: 'select-button', label: '单选按钮', props: { title: '家', subtitle: '上海市浦东新区XX路XX号', trailing: 'select-button', radioState: 'selected' } },
  ],
})
