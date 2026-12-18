import { useState } from 'react'
import { Button, DeviceProvider } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { sheetTemplate } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（自适应高度）',
    // Sheet 挂载到 DeviceProvider 的设备容器（见 packages/ui/src/sheet/rules.md），示例必须包一层
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render(
          { title: '优惠明细' },
          { content: <div className="type-standard-14 p-9 text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    // 与契约的 auto 变体同名（内容与上面的 default 一致——default 本身就是 auto 高度，
    // 这里单独挂一个同名示例满足"每个变体都有一个同名示例"）
    name: 'auto',
    label: '自适应高度（默认）',
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render(
          { title: '优惠明细' },
          { content: <div className="type-standard-14 p-9 text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    name: 'max85',
    label: '固定 85%（内容可滚动）',
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render(
          { title: '优惠券', height: 'max85' },
          { content: <div className="type-standard-14 p-9 text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    // 接手 T5（D-6）：与契约的 placeholder 变体同名。占位浮层只显示中性说明、不渲染 content 插槽，
    // 文案与提单页 deliveryTime 浮层一致（content/pages/checkout/page.json）
    name: 'placeholder',
    label: '占位说明（D-6）',
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render(
          { title: '选择配送时段', placeholder: '占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）' },
          { content: [] },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    // 边界：不传 title，头部只保留右上角关闭图标
    name: 'no-title',
    label: '无标题（仅关闭图标）',
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render({}, { content: <div className="type-standard-14 p-9 text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> }, {})}
      </DeviceProvider>
    ),
  },
  {
    // 异常：内容超出面板高度，面板内滚动（文案取 default 示例同一句，重复 24 行撑高）
    name: 'long-content',
    label: '长内容（超出后面板内滚动）',
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render(
          { title: '优惠明细' },
          {
            content: (
              <div className="type-standard-14 p-9 text-primary">
                {Array.from({ length: 24 }, (_, i) => (
                  <div key={i} className="py-3">
                    第 {i + 1} 行：预估价明细 / 优惠活动 / 优惠券列表
                  </div>
                ))}
              </div>
            ),
          },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    // 空态：content 插槽为空
    name: 'empty-content',
    label: '内容为空（空态）',
    render: () => (
      <DeviceProvider>
        {sheetTemplate.render({ title: '优惠明细' }, { content: [] }, {})}
      </DeviceProvider>
    ),
  },
  { name: 'compact', label: '紧凑选券面板', render: () => <CompactSheetDemo /> },
]

function CompactSheetDemo() {
  const [visible, setVisible] = useState(true)
  const [details, setDetails] = useState(false)
  return <DeviceProvider>
    <Button onPress={() => setVisible(true)}>打开紧凑面板</Button>
    {visible && sheetTemplate.render({ title: '优惠券', height: 'max70', headerVariant: 'compact', leadingLabel: details ? '返回选券' : '优惠说明' }, { content: <p className="p-9 type-standard-14">{details ? '每张券的门槛、有效期与适用商品以券面说明为准。' : '按券面说明选择优惠券'}</p> }, { closeOverlay: () => setVisible(false), handler: event => event === 'leadingPress' ? () => setDetails(!details) : () => setVisible(false) })}
  </DeviceProvider>
}
