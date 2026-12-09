import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { adSlotBlock } from './index.js'

// 接手 T13：示例与契约变体一一同名、props 相同
export const demos: Demo[] = [
  {
    name: 'default',
    label: '占位广告（订单详情帧 25708:176020）',
    render: () => adSlotBlock.render(adSlotBlock.props.parse({}), demoBlockContext('ad-slot-demo-default')),
  },
  {
    // 多状态：带广告图与 alt（真实页面 `order-detail` 不传任何 props，示例用占位图）
    name: 'with-image',
    label: '带广告图与 alt',
    render: () =>
      adSlotBlock.render(
        adSlotBlock.props.parse({ image: placeholderImage('广告位', 750, 160), alt: '生鲜特惠广告位' }),
        demoBlockContext('ad-slot-demo-with-image'),
      ),
  },
  {
    // 多状态：带广告图但不传 alt（用契约默认的「广告」）
    name: 'image-no-alt',
    label: '带图、无 alt',
    render: () =>
      adSlotBlock.render(
        adSlotBlock.props.parse({ image: placeholderImage('广告位', 750, 160) }),
        demoBlockContext('ad-slot-demo-image-no-alt'),
      ),
  },
  {
    // 空态：只传 alt、不传 image（image 可选）
    name: 'alt-only',
    label: '仅 alt、无图（空态）',
    render: () =>
      adSlotBlock.render(
        adSlotBlock.props.parse({ alt: '订单详情页广告位' }),
        demoBlockContext('ad-slot-demo-alt-only'),
      ),
  },
]
