// 视觉参考：「搜索栏」（Figma AJikPirZmrpaP59L6Gqhnn 25699:17908）的
// 白色圆角输入区样式（type="search"）；Figma「备注」屏（AJikPirZmrpaP59L6Gqhnn，node 25720:189503，
// 见 fig.xml）的矩形输入框样式（type="text"，默认）。两个来源都只是
// "样式参考"，不是现成组件搬运——详细取舍见 rules.md。
import { z } from 'zod'
import { defineContract, iconNameSchema } from '../contract/index.js'
import { inputMeta } from './input.meta.js'

const TYPES = ['text', 'search'] as const

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const inputOnChangePayload = z.object({ value: z.string().meta({ label: '变化后的新值' }) })

export const inputContract = defineContract({
  ...inputMeta,
  label: '输入框',
  layer: 'ui',
  status: 'stable',
  summary: '单行文本输入：受控/非受控、占位、清除按钮、禁用；text=矩形样式（默认），search=搜索栏白色圆角样式',
  source: 'packages/ui/src/input',
  props: z.object({
    type: z.enum(TYPES).optional().meta({
      label: '类型',
      description: 'text=矩形样式（默认，参考 Figma「备注」屏输入框）；search=白色圆角胶囊样式（参考「搜索栏」输入区）',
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
    clearIcon: iconNameSchema().optional().meta({ label: '清除图标', description: '默认circle-Close；搜索业务可选circle-Close-filled面性图标，清空与焦点行为不变' }),
    trailing:z.custom<unknown>().optional().meta({label:'输入后装饰插槽'}),
    contentSized:z.boolean().optional().meta({label:'内容宽输入',description:'供搜索底纹词旁标签使用；仍保留原生输入'}),
    embedded:z.boolean().optional().meta({label:'嵌入搜索容器',description:'去掉背景和左右内边距，尺寸与输入行为不变'}),
    readOnly: z.boolean().optional().meta({ label: '只读', description: '允许聚焦复制，不编辑、不显示清除操作' }),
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
    { name: 'search', label: '白色圆角样式（搜索栏）', props: { type: 'search', placeholder: '搜索商品', 'aria-label': '搜索' } },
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
