// 节点安全的定义数据（不含 render）。参考 ddds `src/page-engine/templates/半屏面板.tsx`。
import { z } from 'zod'
import type { TemplateDef } from '../../define.js'

export const sheetProps = z.object({
  title: z.string().optional().meta({ label: '标题', description: '透传给 ui Sheet 的 title；不传则头部只保留右上角关闭图标' }),
  height: z.enum(['auto', 'max85']).optional().meta({
    label: '高度',
    description: '透传给 ui Sheet 的 height：auto=按内容自适应（默认），max85=固定为设备容器高度的 85%',
  }),
})

export const sheetDef = {
  name: 'SheetTemplate',
  label: '半屏面板',
  version: '1.0.0',
  status: 'draft',
  summary: '浮层骨架：从底部滑出的半屏面板，承载优惠面板等需要在页面内展示的滚动内容',
  source: 'packages/blocks/src/templates/sheet',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:144098' },
  props: sheetProps,
  slots: ['content'],
  variants: [
    { name: 'auto', label: '自适应高度（默认）', props: { title: '优惠明细' } },
    { name: 'max85', label: '固定 85%（内容可滚动）', props: { title: '优惠券', height: 'max85' } },
  ],
} satisfies Omit<TemplateDef<typeof sheetProps.shape>, 'render'>
