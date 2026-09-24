import { z } from 'zod'
import { defineContract } from '../contract/index.js'

export const toastContract = defineContract({
  name: 'Toast',
  label: '轻提示',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '轻量非打断的操作反馈，居中浮于设备容器，自动消失',
  base: 'antd-mobile/Toast',
  props: z.object({
    visible: z.boolean().meta({ label: '是否显示' }),
    content: z.string().meta({ label: '文案' }),
    duration: z.number().optional().meta({
      label: '自动关闭时延（ms）',
      description: '默认 2000ms；传 0 永不自动关闭',
    }),
    onClose: z.custom<() => void>().optional().meta({ label: '消失后回调', description: '用于把调用方的 visible 重置为 false' }),
  }),
  variants: [{ name: 'basic', label: '基础文字提示', props: { visible: true, content: '已收藏' } }],
  events: [{ name: 'close', label: '消失后（自动或手动关闭）' }],
})
