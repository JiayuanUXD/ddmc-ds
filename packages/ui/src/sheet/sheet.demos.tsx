import { useState } from 'react'
import { Button } from '../button/Button.js'
import { OverlayInPlaceContext } from '../device/overlay-in-place-context.js'
import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { Sheet } from './Sheet.js'

function MotionDemo() {
  const [visible, setVisible] = useState(true)
  return (
    <OverlayInPlaceContext.Provider value={false}>
      <DeviceProvider>
        <div className="flex flex-col gap-12 p-12">
          <Button onPress={() => setVisible(true)}>打开面板体验动效</Button>
          <p className="type-standard-14 text-secondary">从标题栏向下拖动，或将内容滚到顶部后下拉。拖动不足时松开会回位。</p>
        </div>
        <Sheet visible={visible} title="动效体验" height="max85" onClose={() => setVisible(false)}>
          <div className="flex flex-col gap-12 p-12">
            <p className="type-standard-14 text-secondary">下拉达到 150px 或速度达到 600px/s 时关闭，也可点击关闭图标或蒙层。</p>
            {Array.from({ length: 30 }, (_, index) => <p key={index} className="type-standard-14 text-primary">优惠说明 · 第 {index + 1} 项</p>)}
          </div>
        </Sheet>
      </DeviceProvider>
    </OverlayInPlaceContext.Provider>
  )
}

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
  { name: 'motion', label: '动效与手势体验（可关闭并重新打开）', render: () => <MotionDemo /> },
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
  { name: 'compact', label: '紧凑选券面板·定位说明', render: () => <DeviceProvider>
    <Sheet visible title="优惠券" height="max70" headerVariant="compact" leadingLabel="优惠说明" onLeadingPress={() => document.getElementById('compact-sheet-guidance')?.scrollIntoView({ block: 'start', behavior: 'smooth' })} onClose={() => {}}>
      <div className="flex flex-col gap-12 p-12">
        {Array.from({ length: 20 }, (_, index) => <p key={index} className="type-standard-14">优惠券 · 第 {index + 1} 张</p>)}
        <p id="compact-sheet-guidance" className="type-standard-14 text-secondary">优惠说明：每张券的门槛、有效期与适用商品以券面说明为准。</p>
      </div>
    </Sheet>
  </DeviceProvider> },
]
