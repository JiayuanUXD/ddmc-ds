import { z } from 'zod'
import { blockDef } from '../define.js'

/** 提单页收货地址模块（接手 T12 按 Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「收货地址模块」25720:188907 重做）。
 *
 * 自上而下：页签（25720:188908，「送货上门」选中 / 「站点自提」未选，中间是异形连接切图 25720:188911）→ 地址与联系人（「地址」组件 21814:31524，
 * 帧实例 25720:188922）→ 地址距离提示（组件 5702:192106「50m<M<100m」，帧实例 25720:188923）→ 收货备注（25720:188924）。
 * 帧里隐藏的「距离较远」行（25720:188918，visible=false）不还原。配送时段在下面的甬道商卡里（OrderItemCorridor 的 deliveryPress），本楼层没有。 */
export const checkoutAddressDistanceTipSchema = z.object({
  tag: z.string().meta({ label: '左侧标签文字，如「温馨提示」' }),
  text: z.string().meta({ label: '提示文案，如「所选地址距离您300m以上，请仔细核对」' }),
  highlight: z.string().optional().meta({ label: '文案里标红的一段（第一次出现处），如「300m」' }),
})

export const checkoutAddressDeliveryProps = z.object({
  deliveryTabText: z.string().default('送货上门').meta({ label: '左页签（选中）文字' }),
  pickupTabText: z.string().default('站点自提').meta({ label: '右页签（未选）文字' }),
  address: z.string().meta({ label: '收货地址（16/18/500，一行）' }),
  contact: z.string().meta({ label: '联系人与电话，整段文字，如「叮小咚  16660654099」' }),
  distanceTip: checkoutAddressDistanceTipSchema.optional().meta({ label: '地址距离提示；不传不显示' }),
  remarkLabel: z.string().default('收货备注').meta({ label: '备注行左侧标题' }),
  remark: z.string().optional().meta({ label: '备注内容（右对齐，一行）；不传时备注行只显示标题与箭头' }),
})

export const checkoutAddressDeliveryDef = blockDef({
  name: 'CheckoutAddressDelivery',
  label: '提单收货地址',
  version: '2.0.0',
  status: 'draft',
  summary: '提单页收货地址模块：「送货上门 / 站点自提」页签、收货地址与联系人、地址距离提示、收货备注；按 Figma 收货地址模块 25720:188907',
  source: 'packages/blocks/src/checkout-address-delivery',
  props: checkoutAddressDeliveryProps,
  slots: ['content'],
  events: [
    { name: 'addressPress', label: '点收货地址（地址与联系人两行）' },
    { name: 'pickupTabPress', label: '点「站点自提」页签（帧里没有站点自提的内容设计，页面不绑定）' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '提单页帧（25720:188907）',
      props: {
        address: '上海市浦东新区鑫智慧企业园2号楼11',
        contact: '叮小咚  16660654099',
        distanceTip: { tag: '温馨提示', text: '所选地址距离您300m以上，请仔细核对', highlight: '300m' },
        remark: '联系不上我时放家门口；到了不要敲门',
      },
    },
    {
      // 多状态：不传 distanceTip（可选），不显示距离温馨提示
      name: 'no-distance-tip',
      label: '无距离提示',
      props: {
        address: '上海市浦东新区鑫智慧企业园2号楼11',
        contact: '叮小咚  16660654099',
        remark: '联系不上我时放家门口；到了不要敲门',
      },
    },
    {
      // 多状态：不传 remark（可选），不显示收货备注
      name: 'no-remark',
      label: '无收货备注',
      props: {
        address: '上海市浦东新区鑫智慧企业园2号楼11',
        contact: '叮小咚  16660654099',
        distanceTip: { tag: '温馨提示', text: '所选地址距离您300m以上，请仔细核对', highlight: '300m' },
      },
    },
    {
      // 边界：只传必填的地址与联系人（真实数据 `checkout.address` 的两项必填字段）
      name: 'minimal',
      label: '仅地址与联系人',
      props: {
        address: '上海市浦东新区鑫智慧企业园2号楼11',
        contact: '叮小咚  16660654099',
      },
    },
  ],
})

export default checkoutAddressDeliveryDef
