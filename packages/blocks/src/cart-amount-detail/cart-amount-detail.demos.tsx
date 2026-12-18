import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartAmountDetailBlock } from './index.js'
import { cartAmountDetailDef } from './cart-amount-detail.contract.js'

const defaultProps = cartAmountDetailDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '金额明细（25708:106019）',
    render: () => cartAmountDetailBlock.render(cartAmountDetailBlock.props.parse(defaultProps), demoBlockContext('cart-amount-detail-1')),
  },
  {
    // 空态：没有商品缩略图（`thumbs` 允许为空数组）
    name: 'no-thumbs',
    label: '无商品缩略图（空态）',
    render: () =>
      cartAmountDetailBlock.render(
        cartAmountDetailBlock.props.parse({
          thumbs: [],
          totalCountText: '共10件',
          goodsOrigin: '112',
          goodsAmount: '44',
          discountTotal: '6',
          promoDiscount: '1',
          couponDiscount: '3',
          subtotal: '38',
          deliveryOrigin: '8',
          deliveryFee: '3',
          deliveryNote: '基础配送费¥0+超重配送费¥0+春节服务费¥3',
        }),
        demoBlockContext('cart-amount-detail-no-thumbs'),
      ),
  },
  {
    // 多状态：没有选中的优惠券（`selectedCoupons` 允许为空数组）
    name: 'no-coupons',
    label: '无选中优惠券',
    render: () =>
      cartAmountDetailBlock.render(
        cartAmountDetailBlock.props.parse({
          thumbs: [{ image: placeholderImage('气泡水', 60, 60), qtyText: 'x1', isGift: false }],
          totalCountText: '共10件',
          goodsOrigin: '112',
          goodsAmount: '44',
          discountTotal: '6',
          promoDiscount: '1',
          couponDiscount: '3',
          selectedCoupons: [],
          subtotal: '38',
          deliveryOrigin: '8',
          deliveryFee: '3',
          deliveryNote: '基础配送费¥0+超重配送费¥0+春节服务费¥3',
        }),
        demoBlockContext('cart-amount-detail-no-coupons'),
      ),
  },
  {
    // 边界：没有任何优惠（金额自洽：商品金额 44 − 优惠 0 = 小计 44）
    name: 'zero-discount',
    label: '无优惠',
    render: () =>
      cartAmountDetailBlock.render(
        cartAmountDetailBlock.props.parse({
          thumbs: [{ image: placeholderImage('气泡水', 60, 60), qtyText: 'x1', isGift: false }],
          totalCountText: '共10件',
          goodsOrigin: '112',
          goodsAmount: '44',
          discountTotal: '0',
          promoDiscount: '0',
          couponDiscount: '0',
          selectedCoupons: [],
          subtotal: '44',
          deliveryOrigin: '8',
          deliveryFee: '3',
          deliveryNote: '基础配送费¥0+超重配送费¥0+春节服务费¥3',
        }),
        demoBlockContext('cart-amount-detail-zero-discount'),
      ),
  },
]
