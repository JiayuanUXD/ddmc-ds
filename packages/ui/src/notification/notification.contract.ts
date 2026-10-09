import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from '../icon/names.js'
import { notificationMeta } from './notification.meta.js'

const IMPORTANCES = ['default', 'general', 'important'] as const
const LEADINGS = ['default', 'icon', 'tag'] as const

export const notificationContract = defineContract({
  ...notificationMeta,
  label: '页内提示',
  layer: 'ui',
  status: 'stable',
  summary: '页面顶部或模块内的单行提示条，不可换行、不打断用户操作',
  source: 'packages/ui/src/notification',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '4131:63108' },
  props: z.object({
    importance: z.enum(IMPORTANCES).optional().meta({
      label: '重要度',
      description: 'Figma「重要度」变体：default=白色半透明+模糊（默认，适合叠在图片/渐变背景上），general=浅灰底（适合外部容器已是白色的场景），important=浅红底（警示/错误/重要通知）',
    }),
    leading: z.enum(LEADINGS).optional().meta({
      label: '左侧修饰',
      description: 'Figma「左侧」变体：default=仅文案（默认），icon=图标+文案，tag=pill 标签+文案；三者互斥',
    }),
    text: z.string().meta({ label: '文案', description: '单行展示，不换行，超出宽度用省略号截断' }),
    iconName: z
      .enum(ICON_NAMES as unknown as [string, ...string[]])
      .optional()
      .meta({ label: '左侧图标名', description: '仅 leading=icon 时生效，默认 "Notice"' }),
    tagText: z.string().optional().meta({ label: '标签文字', description: '仅 leading=tag 时生效，默认「温馨提示」' }),
    closable: z.boolean().optional().meta({ label: '可关闭', description: '是否画出关闭图标，默认 false；与是否有 onClose 无关——onClose 缺席时图标仍画出但不可交互' }),
    closeAriaLabel: z
      .string()
      .optional()
      .meta({ label: '关闭图标无障碍名称', description: '关闭图标本身只是一个裸 Close 图标，没有可读文字；默认「关闭通知」，可覆盖（CONVENTIONS.md §5，Track B 收口）' }),
  }),
  callbacks: [
    { name: 'onClose', label: '关闭回调', description: '点击/键盘激活关闭图标时触发；缺席时关闭图标不可交互（OptionalPressable），无障碍名称取 closeAriaLabel（默认「关闭通知」）' },
  ],
  variants: [
    { name: 'default', label: '默认（最简，仅文案）', props: { text: '您的订单正在配送中' } },
    { name: 'important-icon', label: '重要 + 图标', props: { importance: 'important', leading: 'icon', iconName: 'Danger', text: '支付失败，请重试' } },
    { name: 'general-tag', label: '一般 + 标签（白色容器内）', props: { importance: 'general', leading: 'tag', tagText: '温馨提示', text: '支持7天无理由退换货' } },
    { name: 'important-tag', label: '重要 + 标签', props: { importance: 'important', leading: 'tag', tagText: '警示', text: '库存不足，请尽快下单' } },
    {
      name: 'closable',
      label: '一般 + 可关闭（白色容器内，见常见误用：重要度=default 的模糊态在纯白背景上不显效果）',
      props: { importance: 'general', text: '活动即将结束', closable: true },
    },
    { name: 'no-callback', label: '无回调（mockup：关闭不可交互）', props: { importance: 'general', text: '示例：没有 onClose 时不可交互', closable: true } },
  ],
})
