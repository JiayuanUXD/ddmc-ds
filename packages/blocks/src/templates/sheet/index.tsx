import { DeviceProvider, Sheet } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { defineTemplate } from '../../define.js'
import { sheetDef } from './sheet.contract.js'

export const sheetTemplate = defineTemplate({
  ...sheetDef,
  // ctx.markers spread 到 <Sheet> 本身：Sheet 内部是 antd-mobile Popup，会把内容 portal 到设备容器，
  // 不会把标记透传到什么中间外壳上。ui 的 Sheet 已扩展为转发额外的 data-* 属性到它的 portal 根节点
  // （与 Sheet 自己的 data-ddmc-component/data-ddmc-version 同一个元素；Sheet 自己的这对标记优先，
  // 不会被这里的 data-ddmc-version 覆盖，见 packages/ui/src/sheet/Sheet.tsx）。
  render: (props, slots, ctx) => (
    <Sheet {...ctx.markers} visible title={props.title} height={props.height} onClose={() => ctx.closeOverlay?.()}>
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
