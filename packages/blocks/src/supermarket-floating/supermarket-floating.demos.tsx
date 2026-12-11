import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { supermarketFloatingBlock } from './index.js'

const couponImage = placeholderImage('券', 132, 132)

export const demos: Demo[] = [
  {
    name: 'coupon',
    label: '只有领券入口',
    render: () =>
      supermarketFloatingBlock.render(
        {
          couponImage,
          backTopAlwaysVisible: false,
        },
        demoBlockContext('supermarket-floating-demo-coupon'),
      ),
  },
  {
    name: 'back-top',
    label: '领券入口与回顶',
    render: () =>
      supermarketFloatingBlock.render(
        {
          couponImage,
          backTopAlwaysVisible: true,
        },
        demoBlockContext('supermarket-floating-demo-back-top'),
      ),
  },
]
