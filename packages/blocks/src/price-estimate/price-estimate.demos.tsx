import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { priceEstimateBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '购买 1 份',
    render: () =>
      priceEstimateBlock.render(
        {
          title: '购买 1 份享受以下优惠',
          estimatedPrice: '16.9',
          rows: [
            { label: '商品金额（绿卡价）', value: '￥19.9' },
            { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
          ],
        },
        demoBlockContext('price-estimate-demo'),
      ),
  },
  {
    name: 'multi',
    label: '购买 3 份',
    render: () =>
      priceEstimateBlock.render(
        {
          title: '购买 3 份享受以下优惠',
          estimatedPrice: '11.94',
          total: '合计 ¥47.76',
          rows: [
            { label: '商品金额（绿卡价）', value: '￥19.9', originalValue: '3 × ¥19.9' },
            { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
          ],
        },
        demoBlockContext('price-estimate-demo-multi'),
      ),
  },
]
