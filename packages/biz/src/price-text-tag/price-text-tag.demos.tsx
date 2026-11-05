import type { Demo } from '@ddmc-ds/ui/contracts'
import { PriceTextTag } from './PriceTextTag.js'

export const demos: Demo[] = [
  {
    name: 'overview',
    label: '3 种风格总览',
    render: () => (
      <div className="flex flex-wrap items-center gap-6">
        <PriceTextTag variant="pinkPrice" price="6.5" originalPrice="23.88" />
        <PriceTextTag variant="pinkText" text="尝鲜价¥16.55" />
        <PriceTextTag variant="redText" text="补贴价¥99.9" />
      </div>
    ),
  },
  { name: 'pink-price', label: '粉底价格', render: () => <PriceTextTag variant="pinkPrice" price="6.5" /> },
  {
    name: 'pink-price-with-original',
    label: '粉底价格 + 划线原价',
    render: () => <PriceTextTag variant="pinkPrice" price="6.5" originalPrice="23.88" />,
  },
  { name: 'pink-text', label: '粉底文字（尝鲜价等）', render: () => <PriceTextTag variant="pinkText" text="尝鲜价¥16.55" /> },
  { name: 'red-text', label: '红底文字（补贴价等）', render: () => <PriceTextTag variant="redText" text="补贴价¥99.9" /> },
]
