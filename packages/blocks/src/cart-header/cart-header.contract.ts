import { z } from 'zod'
import { blockDef } from '../define.js'

export const cartHeaderProps = z.object({
  siteName: z.string().meta({ label: '站点名称', description: '当前配送站点，如“长宁站”' }),
  deliveryNotice: z.string().meta({ label: '配送时效', description: '如“最快29分钟送达”' }),
  freeShippingThreshold: z.number().meta({ label: '免运费门槛', description: '元，如 39' }),
  // 接手 T8（T7 评审 Minor 1）：传了 items 时当前金额按 quantities/checkedIds 实时计算，currentAmount 不再起作用，可以不传
  currentAmount: z.number().optional().meta({ label: '当前已选金额', description: '元，如 28.5；传了 items 时不起作用；都不传按 0 算' }),
  notice: z.string().optional().meta({
    label: '运费提示文案',
    description: '如“还差 10.5 元免配送费”；不传或传了 items 时由组件按整数分算出「还差 X 元免配送费」/「已免配送费」',
  }),
  extraTip: z.string().optional().meta({ label: '附加说明', description: '如“自营生鲜满39元免基础运费”' }),
  items: z
    .array(
      z.object({
        id: z.string().meta({ label: '商品 ID' }),
        price: z.string().meta({ label: '售价，如 8.90' }),
      }),
    )
    .optional()
    .meta({ label: '参与计算的商品', description: '传了就按 quantities/checkedIds 实时计算当前金额与差额（与 CartSettleBar 绑定同一组数据）' }),
  quantities: z
    .record(z.string(), z.number().int().min(0))
    .optional()
    .meta({ label: '各商品数量', description: '商品 id → 数量；没写的商品按 1 件算（与 CartSettleBar 相同）。与 CartItemGroup 绑定同一个页面变量' }),
  checkedIds: z
    .array(z.string())
    .optional()
    .meta({ label: '已勾选的商品 id', description: '不传视为都没勾选。与 CartItemGroup 绑定同一个页面变量' }),
})

export const cartHeaderDef = blockDef({
  name: 'CartHeader',
  label: '购物车头部提示',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车顶部站点配送时效提示与满额免运费凑单进度栏',
  source: 'packages/blocks/src/cart-header',
  props: cartHeaderProps,
  slots: ['content'],
  events: [
    {
      name: 'sitePress',
      label: '点击配送站点',
      payload: z.object({
        siteName: z.string().meta({ label: '当前站点名称' }),
      }),
    },
    {
      name: 'addMorePress',
      label: '点击去凑单',
      payload: z.object({
        neededAmount: z.number().meta({ label: '还需凑单金额' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '未达免运费门槛',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        currentAmount: 28.5,
        notice: '还差 10.5 元免配送费',
        extraTip: '自营商品满39元免基础运费',
      },
    },
    {
      name: 'free',
      label: '已达免运费门槛',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        currentAmount: 45.0,
        notice: '已享免运费优惠',
      },
    },
    {
      // 接手 T8（T7 评审 Minor 1）：按商品实时计算。只勾了 c1（8.90 × 2 = 17.80），门槛 39 → 还差 39.00 − 17.80 = 21.20 元
      name: 'computed',
      label: '按商品实时计算差额',
      props: {
        siteName: '叮咚长宁站',
        deliveryNotice: '最快29分钟送达',
        freeShippingThreshold: 39,
        extraTip: '自营生鲜满39元免基础运费',
        items: [
          { id: 'c1', price: '8.90' },
          { id: 'c2', price: '19.90' },
        ],
        quantities: { c1: 2, c2: 1 },
        checkedIds: ['c1'],
      },
    },
  ],
})

export default cartHeaderDef
