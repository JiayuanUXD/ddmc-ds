import { Sheet } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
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
      {/* 接手 T5（D-6，设计负责人 2026-09-30）：placeholder 设置后只显示这段中性说明、不渲染 content 插槽，
          用于尚未实现的功能（原因写在页面配置里），不再借业务楼层（Faq）拼装说明。只用已有设计变量 */}
      {props.placeholder !== undefined ? (
        <p className="type-standard-14 text-tertiary" style={{ padding: vars.space['15'] }}>
          {props.placeholder}
        </p>
      ) : (
        slots.content
      )}
    </Sheet>
  ),
})
