// 视觉源：ddds `src/components/键盘/键盘.tsx`（Figma node `248:72583`）。ddds 没有导出资产文件夹
// （`assets/`），全部按键/图标都是 ddds 自己手写的内联 SVG/CSS 形状——没有可以按 P3-R19 逐字节搬运
// 的导出产物，本组件按新约定重绘（字母键用文字，功能键图标复用/新增到共享 Icon 库，禁止内联 SVG，
// 见 rules.md「决策：功能键图标」）。
import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { keyboardMeta } from './keyboard.meta.js'

const MODES = ['upper', 'lower', 'symbol'] as const

export const keyboardContract = defineContract({
  ...keyboardMeta,
  label: '键盘',
  layer: 'ui',
  status: 'stable',
  summary: '仅用于原型示意的 iOS 系统键盘弹出态 mockup，不是可输入的键盘（不响应点击/键入，没有可聚焦元素）',
  source: 'packages/ui/src/keyboard',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '248:72583' },
  props: z.object({
    mode: z.enum(MODES).optional().meta({
      label: '模式',
      description: 'upper=字母大写（默认）、lower=字母小写、symbol=数字/符号',
    }),
    ariaLabel: z.string().optional().meta({
      label: '无障碍名称',
      description: '整个键盘（role="img"）对无障碍树暴露的名称；默认「键盘（示意）」，可覆盖（CONVENTIONS.md §5，Track B 收口）',
    }),
  }),
  variants: [
    { name: 'upper', label: '字母大写（默认）', props: { mode: 'upper' } },
    { name: 'lower', label: '字母小写', props: { mode: 'lower' } },
    { name: 'symbol', label: '数字/符号', props: { mode: 'symbol' } },
  ],
  states: [
    { name: 'upper', label: '字母大写' },
    { name: 'lower', label: '字母小写' },
    { name: 'symbol', label: '数字/符号' },
  ],
})
