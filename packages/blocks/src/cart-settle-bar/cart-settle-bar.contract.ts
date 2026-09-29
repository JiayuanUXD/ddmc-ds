import { z } from 'zod'
import { blockDef } from '../define.js'

export const cartSettleBarProps = z.object({
  allChecked: z.boolean().default(false).meta({ label: '是否全选' }),
  totalPrice: z.string().default('0.00').meta({ label: '合计金额' }),
  discountDesc: z.string().optional().meta({ label: '已减优惠文案，如 已减¥12.00' }),
  selectedCount: z.number().int().min(0).default(0).meta({ label: '已选商品件数' }),
  disabled: z.boolean().optional().default(false).meta({ label: '是否禁用结算' }),
})

export const cartSettleBarDef = blockDef({
  name: 'CartSettleBar',
  label: '购物车结算底栏',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车底部常驻结算栏：全选切换、总价计算、优惠明细提示与去结算按钮',
  source: 'packages/blocks/src/cart-settle-bar',
  props: cartSettleBarProps,
  slots: ['footer', 'content'],
  events: [
    {
      name: 'checkAll',
      label: '点击全选',
      payload: z.object({
        checked: z.boolean().meta({ label: '全选状态' }),
      }),
    },
    {
      name: 'settle',
      label: '点击去结算',
      payload: z.object({
        count: z.number().meta({ label: '结算商品数' }),
        total: z.string().meta({ label: '结算总额' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '正常结算态',
      props: {
        allChecked: true,
        totalPrice: '72.60',
        discountDesc: '已减¥18.10',
        selectedCount: 3,
        disabled: false,
      },
    },
    {
      name: 'empty',
      label: '未选中禁用态',
      props: {
        allChecked: false,
        totalPrice: '0.00',
        selectedCount: 0,
        disabled: true,
      },
    },
  ],
})

export default cartSettleBarDef
