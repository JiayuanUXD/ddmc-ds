import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { paySuccessBenefitsBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      paySuccessBenefitsBlock.render(
        paySuccessBenefitsBlock.props.parse({
          coupons: [
            { id: 'c1', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券' },
            { id: 'c2', amountInt: '2', amountDec: '.66', countdown: '40:30:12', title: '华东区域鲜花满减券' },
          ],
          activity: {
            id: 'fish',
            image: placeholderImage('活鱼', 120, 120),
            title: '0元领新鲜活鱼',
            subtitle: '快来鱼塘养鱼吧',
          },
          recommendTitle: '猜你喜欢',
        }),
        demoBlockContext('pay-success-benefits-default'),
      ),
  },
]
