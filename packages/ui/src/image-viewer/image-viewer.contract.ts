import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { imageViewerMeta } from './image-viewer.meta.js'

/** CONVENTIONS.md §1：onIndexChange 的载荷，对象参数，不是位置参数 */
export const imageViewerOnIndexChangePayload = z.object({ index: z.number().meta({ label: '当前索引' }) })

export const imageViewerContract = defineContract({
  ...imageViewerMeta,
  label: '图片查看器',
  layer: 'ui',
  status: 'draft',
  summary: '全屏查看一张或多张图片，支持缩放、左右切换、点击/Escape/关闭按钮退出',
  source: 'packages/ui/src/image-viewer',
  base: 'antd-mobile/ImageViewer',
  props: z.object({
    visible: z.boolean().meta({ label: '是否显示' }),
    images: z.array(z.string()).min(1).meta({
      label: '图片地址列表',
      description: '至少 1 张；单图场景传长度为 1 的数组，与多图共用同一套行为（切换手势、计数器仅在多张时出现）',
    }),
    defaultIndex: z.number().int().min(0).optional().meta({
      label: '初始索引',
      description: '每次打开（visible 由 false 变 true）都会跳转到这个索引，默认 0',
    }),
    closeLabel: z.string().optional().meta({
      label: '关闭按钮文案',
      description: '同时驱动关闭按钮的可见文字与无障碍名称（两者保持一致）；默认「关闭」，可覆盖（CONVENTIONS.md §5，Track B 收口）',
    }),
  }),
  callbacks: [
    {
      name: 'onIndexChange',
      label: '切换回调',
      description: '当前图片索引变化时触发（拖动切换，或调用 ref 的 swipeTo）；以 onIndexChange({ index }) 的形式调用（对象参数）',
      payload: imageViewerOnIndexChangePayload,
    },
    { name: 'onClose', label: '关闭回调', description: '点击关闭按钮、点击遮罩、点击图片本体或按 Escape 时触发；由调用方负责把 visible 置为 false' },
  ],
  variants: [
    { name: 'single', label: '单图', props: { visible: true, images: ['single'] } },
    { name: 'multi', label: '多图（可切换）', props: { visible: true, images: ['multi-1', 'multi-2', 'multi-3'] } },
  ],
})
