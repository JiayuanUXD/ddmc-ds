// 视觉参考：Figma「备注」屏（UI-Kits 文件 AJikPirZmrpaP59L6Gqhnn，node 25720:189503/189511，见
// fig.xml）——占位文字、字数统计两个文字节点的几何位置；ddds 没有 Input/TextArea 组件，背景/圆角
// 沿用 Input（type="text"）同款处理，详细取舍见 rules.md。
import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { textAreaMeta } from './text-area.meta.js'

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const textAreaOnChangePayload = z.object({ value: z.string().meta({ label: '变化后的新值' }) })

export const textAreaContract = defineContract({
  ...textAreaMeta,
  label: '多行输入',
  layer: 'ui',
  status: 'stable',
  summary: '多行文本输入：受控/非受控、占位、清除按钮、字数统计（showCount+maxLength）、禁用',
  source: 'packages/ui/src/text-area',
  // 没有设 figma 字段：component-standard.md 规则 2 只在"ddds 源码点名节点"时设置这个字段；
  // TextArea 没有 ddds 源码（ddds 没有这个组件），min-height 的 Figma 依据（25720:189511）
  // 只是几何参考，不是"ddds 命名的节点"，节点引用放在 rules.md 与 text-area.json 的说明里。
  props: z.object({
    value: z.string().optional().meta({
      label: '受控值',
      description: '受控用法：传入后组件不再维护内部状态，需配合 onChange 使用',
    }),
    defaultValue: z.string().optional().meta({
      label: '非受控默认值',
      description: '非受控用法：仅用于首次渲染的初始值；传入 value 后这个字段被忽略',
    }),
    placeholder: z.string().optional().meta({ label: '占位文字' }),
    disabled: z.boolean().optional().meta({
      label: '禁用',
      description: '原生 disabled 属性：不触发 onChange，不显示清除按钮，无法被 Tab 聚焦',
    }),
    maxLength: z.number().optional().meta({ label: '最大字符数', description: '转发为原生 maxlength 属性；配合 showCount 显示字数统计的分母' }),
    showCount: z.boolean().optional().meta({
      label: '显示字数统计',
      description: '需要同时传 maxLength 才会渲染"n/max"字数统计（Figma「备注」屏样式）；只传 showCount 不传 maxLength 不渲染',
    }),
    'aria-label': z.string().optional().meta({
      label: '无障碍名称',
      description: '没有外部 <label htmlFor> 关联时必须传；两者至少存在一个，否则是可访问性缺陷',
    }),
    id: z.string().optional().meta({ label: '元素 id', description: '供外部 <label htmlFor> 关联到这个输入框' }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '值变化回调',
      description: '输入内容变化、或点击清除按钮时触发；对象参数 onChange({ value })，清除时为空字符串',
      payload: textAreaOnChangePayload,
    },
  ],
  variants: [
    { name: 'default', label: '默认（占位文字）', props: { placeholder: '可以告诉我们您的特殊需求', 'aria-label': '备注' } },
    {
      name: 'with-count',
      label: '字数统计（showCount+maxLength）',
      props: { showCount: true, maxLength: 50, defaultValue: '联系不上我时放家门口，到了不要敲门', 'aria-label': '备注' },
    },
    { name: 'disabled', label: '禁用', props: { disabled: true, defaultValue: '联系不上我时放家门口', 'aria-label': '备注' } },
  ],
  states: [
    { name: 'default', label: '默认' },
    { name: 'with-count', label: '字数统计' },
    { name: 'disabled', label: '禁用' },
  ],
})
