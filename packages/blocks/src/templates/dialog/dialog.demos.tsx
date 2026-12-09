import { vars } from '@ddmc-ds/tokens'
import { DeviceProvider } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { dialogTemplate } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '带底部关闭按钮（营销弹窗）',
    render: () => (
      <DeviceProvider>
        {dialogTemplate.render(
          { showCloseBelow: true, maskClosable: true },
          {
            content: (
              <div
                className="bg-card w-full flex flex-col items-center text-center"
                style={{ borderRadius: vars.radius.card, padding: vars.space['24'], gap: vars.space['12'] }}
              >
                <span className="type-header-18 text-primary">超级品牌周</span>
                <span className="type-standard-14 text-secondary">爆款低至买一赠一，限时抢购</span>
              </div>
            ),
          },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    name: 'no-close',
    label: '无底部关闭按钮（公告通知）',
    render: () => (
      <DeviceProvider>
        {dialogTemplate.render(
          { showCloseBelow: false, maskClosable: true },
          {
            content: (
              <div
                className="bg-card w-full flex flex-col items-center text-center"
                style={{ borderRadius: vars.radius.card, padding: vars.space['24'], gap: vars.space['12'] }}
              >
                <span className="type-header-18 text-primary">订单收取包装费通知</span>
                <span className="type-standard-14 text-secondary">为保障商品妥善送达，平台升级冷链包装材料。</span>
              </div>
            ),
          },
          {},
        )}
      </DeviceProvider>
    ),
  },
  {
    // 多状态：点击遮罩不关闭（`maskClosable` 取 false）
    name: 'mask-not-closable',
    label: '点击遮罩不关闭',
    render: () => (
      <DeviceProvider>
        {dialogTemplate.render(
          { showCloseBelow: true, maskClosable: false },
          {
            content: (
              <div
                className="bg-card w-full flex flex-col items-center text-center"
                style={{ borderRadius: vars.radius.card, padding: vars.space['24'], gap: vars.space['12'] }}
              >
                <span className="type-header-18 text-primary">超级品牌周</span>
                <span className="type-standard-14 text-secondary">爆款低至买一赠一，限时抢购</span>
              </div>
            ),
          },
          {},
        )}
      </DeviceProvider>
    ),
  },
]
