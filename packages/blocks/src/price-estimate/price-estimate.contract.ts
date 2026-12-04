// 节点安全的定义数据（不含 render）。参考设计稿「预估价明细」（Figma AJikPirZmrpaP59L6Gqhnn 25708:144104）。
import { z } from 'zod'
import { blockDef } from '../define.js'

const priceRowSchema = z.object({
  label: z.string().meta({ label: '行名', description: '如"商品金额（绿卡价）""促销（满15.0元减3.0元）"' }),
  value: z.string().meta({ label: '行值', description: '需自带正负号/¥，如"￥19.9""-￥3"' }),
  originalValue: z.string().optional().meta({ label: '划线原值', description: '如"3 × ¥19.9"' }),
  discount: z.boolean().optional().meta({ label: '是否减免', description: 'true 时该行文字显示为价格红色，默认 false' }),
})

export const priceEstimateProps = z.object({
  title: z.string().meta({ label: '标题', description: '如"购买 1 份享受以下优惠"' }),
  estimatedPrice: z.string().meta({ label: '预估单价', description: '不带 ¥，组件已渲染' }),
  total: z.string().optional().meta({ label: '合计', description: '如"合计 ¥47.76"，购买多份时展示' }),
  rows: z.array(priceRowSchema).meta({ label: '明细行' }),
})

export const priceEstimateDef = blockDef({
  name: 'PriceEstimate',
  label: '预估价明细',
  version: '1.0.0',
  status: 'draft',
  summary: '优惠面板中展示按购买份数计算的预估单价与减免明细，通常按份数各放一个实例',
  source: 'packages/blocks/src/price-estimate',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:144104' },
  props: priceEstimateProps,
  slots: ['content'],
  variants: [
    {
      name: 'default',
      label: '购买 1 份',
      props: {
        title: '购买 1 份享受以下优惠',
        estimatedPrice: '16.9',
        rows: [
          { label: '商品金额（绿卡价）', value: '￥19.9' },
          { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
        ],
      },
    },
    {
      name: 'multi',
      label: '购买 3 份',
      props: {
        title: '购买 3 份享受以下优惠',
        estimatedPrice: '11.94',
        total: '合计 ¥47.76',
        rows: [
          { label: '商品金额（绿卡价）', value: '￥19.9', originalValue: '3 × ¥19.9' },
          { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
        ],
      },
    },
    {
      // 空态：没有明细行（`rows` 允许为空数组）
      name: 'empty-rows',
      label: '无明细行（空态）',
      props: { title: '购买 1 份享受以下优惠', estimatedPrice: '16.9', rows: [] },
    },
    {
      // 多状态：只有商品金额、没有优惠行（金额自洽：预估到手价 = 商品金额 19.9）
      name: 'no-discount',
      label: '无优惠（仅商品金额）',
      props: {
        title: '购买 1 份享受以下优惠',
        estimatedPrice: '19.9',
        rows: [{ label: '商品金额（绿卡价）', value: '￥19.9' }],
      },
    },
    {
      // 边界：多份但没有合计行（真实数据 `coupon.estimate.multi` 去掉 total）
      name: 'multi-no-total',
      label: '多份、无合计行',
      props: {
        title: '购买 3 份享受以下优惠',
        estimatedPrice: '11.94',
        rows: [
          { label: '商品金额（绿卡价）', value: '￥19.9', originalValue: '3 × ¥19.9' },
          { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
        ],
      },
    },
  ],
})
