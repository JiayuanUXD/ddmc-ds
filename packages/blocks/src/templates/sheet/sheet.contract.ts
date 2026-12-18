// 节点安全的定义数据（不含 render）。参考设计稿「半屏面板」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144098）。
import { z } from 'zod'
import { templateDef } from '../../define.js'

export const sheetProps = z.object({
  title: z.string().optional().meta({ label: '标题', description: '透传给 ui Sheet 的 title；不传则头部只保留右上角关闭图标' }),
  height: z.enum(['auto', 'max85', 'max70']).optional().meta({
    label: '高度',
    description: '透传给 ui Sheet 的 height：auto=按内容自适应（默认），max85=固定为设备容器高度的 85%',
  }),
  headerVariant: z.enum(['default', 'compact']).optional().meta({ label: '标题栏样式' }),
  leadingLabel: z.string().optional().meta({ label: '标题栏左侧操作文案' }),
  placeholder: z.string().min(1).optional().meta({
    label: '占位说明',
    description:
      '设置后面板只显示这段中性说明、不渲染 content 插槽，用于尚未实现的功能；页面配置里写明原因（D-6）；不接受空字符串（不要占位就不传）',
  }),
})

export const sheetDef = templateDef({
  name: 'SheetTemplate',
  label: '半屏面板',
  version: '1.0.0',
  status: 'draft',
  summary: '浮层骨架：从底部滑出的半屏面板，承载优惠面板等需要在页面内展示的滚动内容',
  source: 'packages/blocks/src/templates/sheet',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:144098' },
  props: sheetProps,
  slots: ['content', 'footer'],
  events: [{ name: 'leadingPress', label: '点击标题栏左侧操作' }, { name: 'close', label: '请求关闭面板', description: '绑定时执行调用方动作；未绑定时默认关闭当前浮层' }],
  variants: [
    { name: 'auto', label: '自适应高度（默认）', props: { title: '优惠明细' } },
    { name: 'max85', label: '固定 85%（内容可滚动）', props: { title: '优惠券', height: 'max85' } },
    {
      name: 'placeholder',
      label: '占位说明（D-6）',
      props: { title: '选择配送时段', placeholder: '占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）' },
    },
    { name: 'no-title', label: '无标题（仅关闭图标）', props: {} },
    { name: 'long-content', label: '长内容（超出后面板内滚动）', props: { title: '优惠明细' } },
    { name: 'empty-content', label: '内容为空（空态）', props: { title: '优惠明细' } },
    { name: 'compact', label: '紧凑选券面板', props: { title: '优惠券', height: 'max70', headerVariant: 'compact', leadingLabel: '优惠说明' } },
  ],
})
