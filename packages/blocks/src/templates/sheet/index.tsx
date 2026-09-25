import { DeviceProvider, Sheet } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { defineTemplate } from '../../define.js'
import { sheetDef } from './sheet.contract.js'

export const sheetTemplate = defineTemplate({
  ...sheetDef,
  render: (props, slots, ctx) => (
    <Sheet visible title={props.title} height={props.height} onClose={() => ctx.closeOverlay?.()}>
      {slots.content}
    </Sheet>
  ),
})

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（自适应高度）',
    // Sheet 挂载到 DeviceProvider 的设备容器（见 packages/ui/src/sheet/rules.md），示例必须包一层
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render(
          { title: '优惠明细' },
          { content: <div className="type-standard-14 p-card-padding text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
          {},
        )}
      </DeviceProvider>
    ),
  },
]
