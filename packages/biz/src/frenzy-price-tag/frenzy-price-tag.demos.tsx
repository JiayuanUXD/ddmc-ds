import type { Demo } from '@ddmc-ds/ui/contracts'
import { FrenzyPriceTag } from './FrenzyPriceTag.js'

export const demos: Demo[] = [
  {
    name: 'overview',
    label: '不同位数的价格',
    render: () => (
      <div className="flex flex-wrap items-center gap-6">
        <FrenzyPriceTag price="5.8" />
        <FrenzyPriceTag price="19.88" />
        <FrenzyPriceTag price="190.88" />
      </div>
    ),
  },
  { name: 'short', label: '一位小数（如 5.8）', render: () => <FrenzyPriceTag price="5.8" /> },
  { name: 'medium', label: '两位整数+小数（如 19.88）', render: () => <FrenzyPriceTag price="19.88" /> },
  { name: 'long', label: '三位整数+小数（如 190.88）', render: () => <FrenzyPriceTag price="190.88" /> },
]
