import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const cartAmountDetailProps = z.object({
  tip: z.string().default('*实际优惠金额请以确认订单页为准').meta({ label: '顶部提示文案' }),
  thumbs: z
    .array(
      z.object({
        image: z.string().meta({ label: '商品图' }),
        qtyText: z.string().meta({ label: '数量文案' }),
        isGift: z.boolean().default(false).meta({ label: '是否赠品' }),
      }),
    )
    .meta({ label: '商品缩略图列表' }),
  totalCountText: z.string().default('共10件').meta({ label: '总件数文案' }),
  goodsOrigin: z.string().default('112').meta({ label: '商品原价' }),
  goodsAmount: z.string().default('44').meta({ label: '商品现价' }),
  discountTotal: z.string().default('6').meta({ label: '优惠共减' }),
  promoDiscount: z.string().default('1').meta({ label: '活动立减' }),
  couponDiscount: z.string().default('3').meta({ label: '优惠券立减' }),
  selectedCoupons: z.array(z.string()).default(['满20减1(限品类)', '满100享7.5折']).meta({ label: '已选优惠券标签' }),
  subtotal: z.string().default('38').meta({ label: '商品合计（不含配送费）' }),
  deliveryOrigin: z.string().default('8').meta({ label: '配送费原价' }),
  deliveryFee: z.string().default('3').meta({ label: '配送费实付' }),
  deliveryNote: z.string().default('基础配送费¥0+超重配送费¥0+春节服务费¥3').meta({ label: '配送费说明' }),
})

export const cartAmountDetailDef = blockDef({
  name: 'CartAmountDetail',
  label: '购物车金额明细面板',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车金额明细半屏弹窗正文，展示商品缩略图走廊、商品金额、活动立减、已选优惠券与配送费明细',
  source: 'packages/blocks/src/cart-amount-detail',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:106019' },
  props: cartAmountDetailProps,
  slots: ['content'],
  events: [],
  variants: [
    {
      name: 'default',
      label: '金额明细（25708:106019）',
      props: {
        thumbs: [
          { image: placeholderImage('商品1', 100, 100), qtyText: 'x1' },
          { image: placeholderImage('赠品', 100, 100), qtyText: 'x2', isGift: true },
          { image: placeholderImage('商品3', 100, 100), qtyText: 'x1' },
          { image: placeholderImage('商品4', 100, 100), qtyText: 'x1' },
        ],
      },
    },
    {
      // 空态：没有商品缩略图（`thumbs` 允许为空数组）
      name: 'no-thumbs',
      label: '无商品缩略图（空态）',
      props: {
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
      },
    },
    {
      // 多状态：没有选中的优惠券（`selectedCoupons` 允许为空数组）
      name: 'no-coupons',
      label: '无选中优惠券',
      props: {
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
      },
    },
    {
      // 边界：没有任何优惠（金额自洽：商品金额 44 − 优惠 0 = 小计 44）
      name: 'zero-discount',
      label: '无优惠',
      props: {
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
      },
    },
  ],
})

export default cartAmountDetailDef
