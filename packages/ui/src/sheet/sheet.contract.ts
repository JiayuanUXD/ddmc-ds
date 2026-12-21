import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { sheetMeta } from './sheet.meta.js'

const HEIGHTS = ['auto', 'max85', 'max70'] as const

export const sheetContract = defineContract({
  ...sheetMeta,
  label: '半屏面板',
  layer: 'ui',
  status: 'draft',
  summary: '从底部滑出的半屏浮层，承载优惠面板等需要在页面内展示的滚动内容',
  source: 'packages/ui/src/sheet',
  base: 'antd-mobile/Popup',
  props: z.object({
    visible: z.boolean().meta({ label: '是否显示' }),
    subtitle: z.string().optional().meta({ label: '标题说明' }),
    initialFocus: z.enum(['default', 'input']).optional().meta({ label: '初始焦点', description: '输入类抽屉可直接聚焦输入框；默认聚焦标题' }),
    title: z.string().optional().meta({
      label: '标题',
      description: '居中展示在头部；不传则头部只保留右上角关闭图标',
    }),
    height: z.enum(HEIGHTS).optional().meta({
      label: '高度',
      description: 'auto=按内容自适应，最小 25%、最高 85%（默认）；max85=固定85%；max70=按原稿固定约70%，内容区域内部滚动',
    }),
    headerVariant: z.enum(['default', 'compact']).optional().meta({ label: '标题栏样式', description: 'default=既有54高标题栏，compact=46高、18号标题、12圆角' }),
    leadingLabel: z.string().optional().meta({ label: '标题栏左侧操作文案' }),
    closeLabel: z.string().optional().meta({
      label: '关闭按钮无障碍名称',
      description: '读屏念出的关闭按钮名称，默认「关闭」；有更具体的语境时覆盖（如「关闭优惠券面板」）',
    }),
    children: z.custom<unknown>().optional().meta({ label: '内容' }),
    footer: z.custom<unknown>().optional().meta({ label: '固定底部操作区', description: '在滚动内容之外展示，由调用方提供操作组件' }),
  }),
  callbacks: [{ name: 'onLeadingPress', label: '左侧操作', description: '查看说明等左侧入口' }, { name: 'onClose', label: '关闭回调', description: '点遮罩、关闭图标、Escape 或下拉达到距离/速度阈值时触发，由调用方把 visible 置为 false' }],
  variants: [
    { name: 'auto', label: '自适应高度（默认）', props: { visible: true, title: '优惠明细', height: 'auto' } },
    { name: 'motion', label: '动效与手势体验', props: { visible: true, title: '动效体验', height: 'max85' } },
    { name: 'max85', label: '固定 85%（内容可滚动）', props: { visible: true, title: '优惠券', height: 'max85' } },
    { name: 'compact', label: '紧凑选券面板', props: { visible: true, title: '优惠券', height: 'max70', headerVariant: 'compact', leadingLabel: '优惠说明' } },
  ],
})
