import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutPriceDetailBlock } from './index.js'
import { checkoutPriceDetailDef } from './checkout-price-detail.contract.js'

// 接手 T12：示例与契约变体一一同名、props 相同（default＝提单页帧 25720:188948）
const frame = checkoutPriceDetailDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '提单页帧（25720:188948）',
    render: () => checkoutPriceDetailBlock.render(checkoutPriceDetailBlock.props.parse(frame), demoBlockContext('checkout-price-detail-demo-default')),
  },
  {
    // 空态：没有费用明细行（`rows` 允许为空数组），保留合计
    name: 'empty',
    label: '无明细行（空态）',
    render: () =>
      checkoutPriceDetailBlock.render(
        checkoutPriceDetailBlock.props.parse({
          rows: [],
          balance: { label: '余额', text: '用通用余额抵扣¥20', highlight: '¥20' },
          balanceChecked: true,
          subtotal: { discount: '已优惠 ¥4', amount: '17' },
        }),
        demoBlockContext('checkout-price-detail-demo-empty'),
      ),
  },
  {
    // 多状态：不传 balance（可选），不显示余额抵扣
    name: 'no-balance',
    label: '无余额抵扣',
    render: () =>
      checkoutPriceDetailBlock.render(
        checkoutPriceDetailBlock.props.parse({
          rows: [
            { label: '商品金额', subtitle: '共10件', originalValue: '¥112', value: '¥102' },
            { label: '配送费', tag: '满39元已免基础配送费', help: true, originalValue: '¥5', value: '¥0', arrow: true, loose: true },
            { label: '包装费', originalValue: '¥1', value: '¥0', arrow: true },
            { label: '开通绿卡', value: '¥45', tone: 'dark' },
            { label: '活动立减', value: '-¥50', tone: 'discount' },
            { label: '优惠券', hint: '已选最大优惠', value: '-¥50', tone: 'discount', arrow: true },
          ],
          subtotal: { discount: '已优惠 ¥4', amount: '17' },
        }),
        demoBlockContext('checkout-price-detail-demo-no-balance'),
      ),
  },
  {
    // 边界：只有一行明细（真实数据 `checkout.priceDetail.rows` 的第一行）
    name: 'single-row',
    label: '单行明细',
    render: () =>
      checkoutPriceDetailBlock.render(
        checkoutPriceDetailBlock.props.parse({
          rows: [{ label: '商品金额', subtitle: '共10件', originalValue: '¥112', value: '¥102' }],
          subtotal: { discount: '已优惠 ¥4', amount: '17' },
        }),
        demoBlockContext('checkout-price-detail-demo-single-row'),
      ),
  },
]
