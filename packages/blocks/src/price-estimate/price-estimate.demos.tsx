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
  {
    // 空态：没有明细行（`rows` 允许为空数组）
    name: 'empty-rows',
    label: '无明细行（空态）',
    render: () =>
      priceEstimateBlock.render(
        { title: '购买 1 份享受以下优惠', estimatedPrice: '16.9', rows: [] },
        demoBlockContext('price-estimate-empty-rows'),
      ),
  },
  {
    // 多状态：只有商品金额、没有优惠行（金额自洽：预估到手价 = 商品金额 19.9）
    name: 'no-discount',
    label: '无优惠（仅商品金额）',
    render: () =>
      priceEstimateBlock.render(
        {
          title: '购买 1 份享受以下优惠',
          estimatedPrice: '19.9',
          rows: [{ label: '商品金额（绿卡价）', value: '￥19.9' }],
        },
        demoBlockContext('price-estimate-no-discount'),
      ),
  },
  {
    // 边界：多份但没有合计行（真实数据 `coupon.estimate.multi` 去掉 total）
    name: 'multi-no-total',
    label: '多份、无合计行',
    render: () =>
      priceEstimateBlock.render(
        {
          title: '购买 3 份享受以下优惠',
          estimatedPrice: '11.94',
          rows: [
            { label: '商品金额（绿卡价）', value: '￥19.9', originalValue: '3 × ¥19.9' },
            { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
          ],
        },
        demoBlockContext('price-estimate-multi-no-total'),
      ),
  },
]
