import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { couponCenterFooterBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      couponCenterFooterBlock.render(
        couponCenterFooterBlock.props.parse({ buttonText: '福利中心' }),
        demoBlockContext('coupon-center-footer-default'),
      ),
  },
]
