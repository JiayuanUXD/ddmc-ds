import { z } from 'zod'
import { blockDef } from '../define.js'

export const cartSettleBarProps = z.object({
  allChecked: z.boolean().default(false).meta({ label: '是否全选' }),
  totalPrice: z.string().default('0.00').meta({ label: '合计金额' }),
  discountDesc: z.string().optional().meta({ label: '已减优惠文案，如 已减¥12.00' }),
  selectedCount: z.number().int().min(0).default(0).meta({ label: '已选商品件数' }),
  disabled: z.boolean().optional().default(false).meta({ label: '是否禁用结算' }),
  // 接手 T7（评审 C4）：传了 items 时，合计/已减/件数/全选/禁用都由组件按整数分实时计算，上面五个字段不再起作用
  items: z
    .array(
      z.object({
        id: z.string().meta({ label: '商品 ID' }),
        price: z.string().meta({ label: '售价，如 8.90' }),
        originPrice: z.string().optional().meta({ label: '划线原价，如 12.80（有才计入已减）' }),
      }),
    )
    .optional()
    .meta({ label: '参与结算的商品', description: '传了就按 quantities/checkedIds 实时计算合计、已减、件数、全选与禁用' }),
  quantities: z
    .record(z.string(), z.number().int().min(0))
    .optional()
    .meta({ label: '各商品数量', description: '商品 id → 数量；没写的商品按 1 件算。与 CartItemGroup 绑定同一个页面变量' }),
  checkedIds: z
    .array(z.string())
    .optional()
    .meta({ label: '已勾选的商品 id', description: '不传视为都没勾选。与 CartItemGroup 绑定同一个页面变量' }),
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
        checkedIds: z.array(z.string()).meta({ label: '点击之后全部已勾选的商品 id', description: '全选时是 items 的全部 id，取消全选时为空；没传 items 时恒为空数组' }),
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
    {
      // 接手 T7：按商品实时计算。只勾了 c1（8.90 × 2，划线 12.80）：合计 17.80、已减 (12.80 − 8.90) × 2 = 7.80、2 件，未全选
      name: 'computed',
      label: '按商品实时计算',
      props: {
        items: [
          { id: 'c1', price: '8.90', originPrice: '12.80' },
          { id: 'c2', price: '19.90', originPrice: '20.89' },
        ],
        quantities: { c1: 2, c2: 1 },
        checkedIds: ['c1'],
      },
    },
  ],
})

export default cartSettleBarDef
