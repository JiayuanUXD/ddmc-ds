import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { orderCardListBlock } from './index.js'

const DEMO_THUMB = placeholderImage('元气森林', 120, 120)

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（待支付/待分拣/分拣中）',
    render: () =>
      orderCardListBlock.render(
        orderCardListBlock.props.parse({
          activeTab: 'all',
          orders: [
            {
              id: 'ord-1',
              tabGroup: 'pending-pay',
              time: '2017-11-16 18:23:21',
              statusText: '待支付',
              thumbnails: [DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB],
              hasMoreThumbnails: true,
              itemCount: 3,
              totalPrice: '10.50',
              feeNote: '(含配送费 ¥5.00)',
              showMore: true,
              actions: [
                { key: 'edit', label: '修改订单信息', variant: 'neutral' },
                { key: 'share', label: '分享', variant: 'neutral' },
                { key: 'pay', label: '去支付06:03', variant: 'primary' },
              ],
            },
            {
              id: 'ord-2',
              tabGroup: 'pending-receive',
              time: '2017-11-16 18:23:21',
              statusText: '待分拣',
              thumbnails: [DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB],
              hasMoreThumbnails: true,
              itemCount: 3,
              totalPrice: '10.50',
              feeNote: '(含配送费 ¥5.00)',
              showMore: true,
              actions: [
                { key: 'share', label: '分享', variant: 'neutral' },
                { key: 'urge', label: '催单', variant: 'neutral' },
                { key: 'append', label: '追加商品', variant: 'secondary' },
              ],
            },
            {
              id: 'ord-3',
              tabGroup: 'pending-receive',
              time: '2017-11-16 18:23:21',
              statusText: '分拣中',
              thumbnails: [DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB, DEMO_THUMB],
              hasMoreThumbnails: true,
              itemCount: 3,
              totalPrice: '10.50',
              feeNote: '(含配送费 ¥5.00)',
              showMore: false,
              actions: [],
            },
          ],
        }),
        demoBlockContext('order-card-list-demo-default'),
      ),
  },
]
