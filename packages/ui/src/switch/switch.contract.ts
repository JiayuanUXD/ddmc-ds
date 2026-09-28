import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { switchMeta } from './switch.meta.js'

const SIZES = ['large', 'medium', 'small'] as const

/** CONVENTIONS.md §1：onChange 的载荷，对象参数，不是位置参数 */
export const switchOnChangePayload = z.object({ checked: z.boolean().meta({ label: '切换后的新状态' }) })

export const switchContract = defineContract({
  ...switchMeta,
  label: '开关',
  layer: 'ui',
  status: 'stable',
  summary: '开关类设置项，支持大/中/小三种尺寸',
  source: 'packages/ui/src/switch',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '3815:17862' },
  props: z.object({
    size: z.enum(SIZES).optional().meta({
      label: '尺寸',
      description: 'Figma variant「尺寸」：large=大（56×32，默认），medium=中（48×24），small=小（32×16）',
    }),
    checked: z.boolean().optional().meta({
      label: '选中态（受控）',
      description: '受控用法：传入后组件不再维护内部状态，展示以它为准；需配合 onChange 使用',
    }),
    defaultChecked: z.boolean().optional().meta({
      label: '默认选中态（非受控）',
      description: '非受控用法：仅用于首次渲染的初始值，默认 false；传入 checked 后这个字段被忽略',
    }),
    disabled: z.boolean().optional().meta({
      label: '禁用',
      description: '原生 disabled 属性：不触发 onChange，且无法被 Tab 聚焦（与 Button 处理 disabled 的方式一致，见 rules.md）',
    }),
    'aria-label': z.string().meta({
      label: '无障碍名称',
      description: '必须传：没有可见文案的开关本身没有名称，无名称的开关是可访问性缺陷（见 rules.md）',
    }),
  }),
  callbacks: [
    {
      name: 'onChange',
      label: '切换回调',
      description: '点击、聚焦后按 Space/Enter 切换时触发；对象参数 onChange({ checked })，disabled 时不触发',
      payload: switchOnChangePayload,
    },
  ],
  variants: [
    { name: 'on', label: '大·开', props: { size: 'large', checked: true, 'aria-label': '示例开关' } },
    { name: 'off', label: '大·关', props: { size: 'large', checked: false, 'aria-label': '示例开关' } },
    { name: 'disabled-on', label: '大·禁用·开', props: { size: 'large', checked: true, disabled: true, 'aria-label': '示例开关' } },
    { name: 'disabled-off', label: '大·禁用·关', props: { size: 'large', checked: false, disabled: true, 'aria-label': '示例开关' } },
    { name: 'medium-on', label: '中·开', props: { size: 'medium', checked: true, 'aria-label': '示例开关' } },
    { name: 'medium-off', label: '中·关', props: { size: 'medium', checked: false, 'aria-label': '示例开关' } },
    { name: 'small-on', label: '小·开', props: { size: 'small', checked: true, 'aria-label': '示例开关' } },
    { name: 'small-off', label: '小·关', props: { size: 'small', checked: false, 'aria-label': '示例开关' } },
  ],
  states: [
    { name: 'on', label: '开' },
    { name: 'off', label: '关' },
    { name: 'disabled-on', label: '禁用·开' },
    { name: 'disabled-off', label: '禁用·关' },
  ],
})
