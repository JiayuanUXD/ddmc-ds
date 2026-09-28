// 视觉参考：ddds 搜索栏（~/App/ddds/src/components/搜索栏/搜索栏.tsx，Figma 参考实例 25699:17908）的
// 白色圆角输入区样式（type="search"）；Figma「备注」屏（AJikPirZmrpaP59L6Gqhnn，node 25720:189503，
// 见 fig.xml）的矩形输入框样式（type="text"，默认）。ddds 没有独立的 Input 组件，两个来源都只是
// "样式参考"，不是现成组件搬运——详细取舍见 rules.md。
import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { inputMeta } from './input.meta.js'

const TYPES = ['text', 'search'] as const

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const inputOnChangePayload = z.object({ value: z.string().meta({ label: '变化后的新值' }) })

export const inputContract = defineContract({
  ...inputMeta,
  label: '输入框',
  layer: 'ui',
  status: 'stable',
  summary: '单行文本输入：受控/非受控、占位、清除按钮、禁用；text=矩形样式（默认），search=ddds 搜索栏白色圆角样式',
  source: 'packages/ui/src/input',
  props: z.object({
    type: z.enum(TYPES).optional().meta({
      label: '类型',
      description: 'text=矩形样式（默认，参考 Figma「备注」屏输入框）；search=白色圆角胶囊样式（参考 ddds 搜索栏输入区）',
    }),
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
    maxLength: z.number().optional().meta({ label: '最大字符数', description: '转发为原生 maxlength 属性' }),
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
      payload: inputOnChangePayload,
    },
  ],
  variants: [
    { name: 'text', label: '矩形样式（默认）', props: { type: 'text', placeholder: '请输入门牌号', 'aria-label': '门牌号' } },
    { name: 'search', label: '白色圆角样式（ddds 搜索栏）', props: { type: 'search', placeholder: '搜索商品', 'aria-label': '搜索' } },
    { name: 'with-value', label: '有值（清除按钮可见）', props: { defaultValue: '有机鸡蛋', 'aria-label': '搜索' } },
    { name: 'disabled', label: '禁用', props: { disabled: true, defaultValue: '有机鸡蛋', 'aria-label': '搜索' } },
  ],
  states: [
    { name: 'text', label: '矩形样式' },
    { name: 'search', label: '白色圆角样式' },
    { name: 'with-value', label: '有值' },
    { name: 'disabled', label: '禁用' },
  ],
})
