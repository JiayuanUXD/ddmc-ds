import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { promoGatherFooterBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      promoGatherFooterBlock.render(
        promoGatherFooterBlock.props.parse({ count: 4, totalText: '¥39', buttonText: '去购物车' }),
        demoBlockContext('promo-gather-footer-default'),
      ),
  },
]
