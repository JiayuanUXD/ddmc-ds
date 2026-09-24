import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const TRAILING = ['default', 'button'] as const

export const cellContract = defineContract({
  name: 'Cell',
  label: '列表行',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '通用设置/信息列表行（地址列表、订单条目、设置项）',
  props: z.object({
    avatar: z.boolean().optional().meta({ label: '显示头像', description: '对应 ddds showAvatar' }),
    avatarSrc: z.string().optional().meta({ label: '头像图片', description: '不传时显示占位背景' }),
    title: z.string().meta({ label: '主标题' }),
    infoIcon: z.boolean().optional().meta({ label: '显示说明图标', description: '主标题后的信息图标，对应 ddds showInfo' }),
    subtitle: z.string().optional().meta({ label: '副标题', description: '主标题同行展示' }),
    description: z.string().optional().meta({ label: '说明文案', description: '独立一行展示' }),
    trailing: z.enum(TRAILING).optional().meta({
      label: '右侧类型',
      description: 'default=文字+箭头（原「默认」），button=按钮（原「按钮」）；默认 default。开关/单选按钮两种右侧类型依赖尚未迁移的组件，本阶段未提供',
    }),
    trailingText: z.string().optional().meta({ label: '右副信息', description: '仅 trailing=default 时展示，对应 ddds 右副信息' }),
    trailingTitle: z.string().optional().meta({ label: '右标题', description: '仅 trailing=default 时展示' }),
    trailingDescription: z.string().optional().meta({ label: '右说明文案', description: '仅 trailing=default 时展示' }),
    showArrow: z.boolean().optional().meta({ label: '显示箭头', description: '仅 trailing=default 时生效，默认 true' }),
    buttonText: z.string().optional().meta({ label: '按钮文案', description: '仅 trailing=button 时使用' }),
    onButtonPress: z.custom<() => void>().optional().meta({ label: '按钮点击回调' }),
    onPress: z.custom<() => void>().optional().meta({ label: '整行点击回调' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    { name: 'default', label: '默认（文字+箭头）', props: { title: '家', subtitle: '收货地址', showArrow: true } },
    { name: 'button', label: '按钮', props: { title: '联系不上时允许放门口', trailing: 'button', buttonText: '设置' } },
    { name: 'avatar', label: '带头像', props: { title: '张三', avatar: true } },
  ],
  events: [
    { name: 'press', label: '整行点击' },
    { name: 'buttonPress', label: '按钮点击' },
  ],
})
