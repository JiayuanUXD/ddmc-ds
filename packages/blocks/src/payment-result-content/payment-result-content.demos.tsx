import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { paymentResultContentBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'guest',
    label: '普通用户',
    render: () => paymentResultContentBlock.render(paymentResultContentBlock.props.parse({ appearance: 'guest' }), demoBlockContext('payment-guest')),
  },
  {
    name: 'member',
    label: '会员用户',
    render: () => paymentResultContentBlock.render(paymentResultContentBlock.props.parse({ appearance: 'member', benefits: { savings: '5.31', cashback: '1.3' } }), demoBlockContext('payment-member')),
  },
]
