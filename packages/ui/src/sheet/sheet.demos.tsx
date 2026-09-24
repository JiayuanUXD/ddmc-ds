import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { Sheet } from './Sheet.js'

export const demos: Demo[] = [
  {
    name: 'auto',
    label: '自适应高度（默认，优惠面板）',
    render: () => (
      <DeviceProvider>
        <Sheet visible title="优惠明细" onClose={() => {}}>
          <div className="flex flex-col gap-6 px-12 py-9">
            <span className="type-standard-14 text-primary">预估到手价 ¥12.90</span>
            <span className="type-standard-12 text-secondary">已为你自动选择最优惠的组合</span>
          </div>
        </Sheet>
      </DeviceProvider>
    ),
  },
  {
    name: 'max85',
    label: '固定 85%（内容可滚动，优惠券列表）',
    render: () => (
      <DeviceProvider>
        <Sheet visible title="优惠券" height="max85" onClose={() => {}}>
          <div className="flex flex-col gap-6 px-12 py-9">
            {Array.from({ length: 20 }, (_, i) => (
              <span key={i} className="type-standard-14 text-primary">
                满 30 减 5 优惠券 · 第 {i + 1} 张
              </span>
            ))}
          </div>
        </Sheet>
      </DeviceProvider>
    ),
  },
]
