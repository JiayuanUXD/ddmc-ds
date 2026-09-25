import { z } from 'zod'
import { defineContract } from '../contract/index.js'

export const pressableContract = defineContract({
  name: 'Pressable',
  label: '可按压容器',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '把任意内容包装成原生可聚焦、可键盘操作的按钮，替代手写 span/div + role="button"',
  props: z.object({
    onPress: z.custom<() => void>().optional().meta({ label: '点击/键盘激活回调' }),
    disabled: z.boolean().optional().meta({ label: '禁用', description: '禁用态不触发 onPress，且无法聚焦；默认 false' }),
    'aria-label': z.string().optional().meta({
      label: '无障碍名称',
      description: '内容只有图标、没有可读文字时必须传，供屏幕阅读器朗读；内容本身是文字时可不传',
    }),
    className: z.string().optional().meta({ label: '类名' }),
    style: z.custom<unknown>().optional().meta({ label: '内联样式' }),
    children: z.custom<unknown>().optional().meta({ label: '内容' }),
  }),
  variants: [
    { name: 'icon-only', label: '纯图标（必须传 aria-label）', props: {} },
    { name: 'with-text', label: '带文字内容', props: {} },
    { name: 'disabled', label: '禁用态', props: { disabled: true } },
  ],
  states: ['default', 'disabled'],
  events: [{ name: 'press', label: '点击/键盘激活' }],
})
