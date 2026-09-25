import { DeviceProvider } from '@ddmc-ds/ui'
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
          { content: <div className="type-standard-14 p-card-padding text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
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
          { content: <div className="type-standard-14 p-card-padding text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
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
          { content: <div className="type-standard-14 p-card-padding text-primary">预估价明细 / 优惠活动 / 优惠券列表</div> },
          {},
        )}
      </DeviceProvider>
    ),
  },
]
