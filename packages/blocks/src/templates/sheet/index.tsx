import { NightDim, Sheet } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'
import { defineTemplate } from '../../define.js'
import { sheetDef } from './sheet.contract.js'

export const sheetTemplate = defineTemplate({
  ...sheetDef,
  // ctx.markers spread 到 <Sheet> 本身：Sheet 内部是 antd-mobile Popup，会把内容 portal 到设备容器，
  // 不会把标记透传到什么中间外壳上。ui 的 Sheet 已扩展为转发额外的 data-* 属性到它的 portal 根节点
  // （与 Sheet 自己的 data-ddmc-component/data-ddmc-version 同一个元素；Sheet 自己的这对标记优先，
  // 不会被这里的 data-ddmc-version 覆盖，见 packages/ui/src/sheet/Sheet.tsx）。
  //
  // 组件暗黑模式 D3：半屏面板骨架也请求整屏 16% 黑蒙层（NightDim）。在 DeviceProvider 里（页面渲染器、示例）设备容器只画一层，
  // 与页面骨架的请求合并，盖在面板与它的遮罩之上——夜间稿里「全局遮罩」是屏帧最上面的图层，在底部弹框与弹框遮罩之上
  // （Figma 暗黑模式文件的分类页夜间帧，见 docs/superpowers/reports/2026-10-09-dark-mode-evidence/D3/）。
  render: (props, slots, ctx) => (
    <>
      <Sheet {...ctx.markers} visible footer={slots.footer} title={props.title} height={props.height} headerVariant={props.headerVariant} leadingLabel={props.leadingLabel} onLeadingPress={ctx.handler?.('leadingPress')} onClose={ctx.handler?.('close') ?? (() => ctx.closeOverlay?.())}>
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
      <NightDim />
    </>
  ),
})
