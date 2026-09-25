import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const VARIANTS = ['primary', 'secondary'] as const
const SIZES = ['xlarge', 'large', 'medium', 'small'] as const

export const buttonContract = defineContract({
  name: 'Button',
  label: '按钮',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '页面或弹窗中需要用户触发主流程操作时使用的通用按钮',
  props: z.object({
    variant: z.enum(VARIANTS).optional().meta({
      label: '类型',
      description: 'Figma variant「类型」，primary=绿色渐变主操作，secondary=白底绿描边次操作；默认 primary',
    }),
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description: 'Figma variant「尺寸」，对应 XLarge(42)/Large(30)/Medium(24)/Small(20)；默认 large',
    }),
    fullWidth: z.boolean().optional().meta({
      label: '撑满宽度',
      description: 'Figma variant「自适应」取反：true=撑满父容器（底部固定操作栏必须为 true），默认 false（内容宽度）',
    }),
    iconLeft: z.custom<unknown>().optional().meta({ label: '左侧图标', description: '必须传 <Icon> 元素' }),
    iconRight: z.custom<unknown>().optional().meta({ label: '右侧图标', description: '必须传 <Icon> 元素' }),
    disabled: z.boolean().optional().meta({ label: '禁用', description: '禁用态置灰且不触发 onPress' }),
    onPress: z.custom<() => void>().optional().meta({ label: '点击回调' }),
    'aria-label': z.string().optional().meta({
      label: '无障碍名称',
      description: '内容只有图标、没有可读文字时必须传，供屏幕阅读器朗读；有文案子节点时可不传',
    }),
    children: z.custom<unknown>().optional().meta({ label: '按钮文案' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    { name: 'primary-xlarge', label: '主要·超大（底部固定操作栏）', props: { variant: 'primary', size: 'xlarge', fullWidth: true } },
    { name: 'primary-large', label: '主要·大（弹窗/卡片内主操作）', props: { variant: 'primary', size: 'large' } },
    { name: 'secondary-large', label: '次要·大（弹窗内取消/返回）', props: { variant: 'secondary', size: 'large' } },
    { name: 'primary-medium', label: '主要·中（列表行内操作）', props: { variant: 'primary', size: 'medium' } },
    { name: 'secondary-medium', label: '次要·中（次要行内操作）', props: { variant: 'secondary', size: 'medium' } },
    { name: 'primary-small', label: '主要·小（紧凑布局）', props: { variant: 'primary', size: 'small' } },
    { name: 'disabled', label: '禁用态', props: { variant: 'primary', size: 'large', disabled: true } },
  ],
  states: ['default', 'disabled'],
  events: [{ name: 'press', label: '点击' }],
})
