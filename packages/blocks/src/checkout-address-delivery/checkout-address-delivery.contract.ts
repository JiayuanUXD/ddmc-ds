import { z } from 'zod'
import { blockDef } from '../define.js'

export const checkoutAddressDeliveryProps = z.object({
  name: z.string().optional().meta({ label: '收货人姓名' }),
  phone: z.string().optional().meta({ label: '收货人手机' }),
  tag: z.string().optional().meta({ label: '地址标签，如“家”' }),
  address: z.string().optional().meta({ label: '详细收货地址' }),
  deliveryTime: z.string().default('今天 18:30-19:00 送达').meta({ label: '预约送达时间' }),
  deliveryType: z.string().default('叮咚专送').meta({ label: '配送服务商' }),
})

export const checkoutAddressDeliveryDef = blockDef({
  name: 'CheckoutAddressDelivery',
  label: '提单地址与配送时效',
  version: '1.0.0',
  status: 'draft',
  summary: '结算提单页顶部收货地址选择卡片与送达预约时段配置',
  source: 'packages/blocks/src/checkout-address-delivery',
  props: checkoutAddressDeliveryProps,
  slots: ['content'],
  events: [
    {
      name: 'addressPress',
      label: '点击选择或更换收货地址',
      payload: z.object({}),
    },
    {
      name: 'deliveryTimePress',
      label: '点击更换配送时段',
      payload: z.object({}),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '已有收货地址',
      props: {
        name: '张先生',
        phone: '138****8888',
        tag: '家',
        address: '上海市长宁区金钟路968号凌空SOHO 1号楼 502室',
        deliveryTime: '今天 18:30-19:00 送达',
        deliveryType: '叮咚专送',
      },
    },
    {
      name: 'empty-address',
      label: '未填写收货地址',
      props: {
        deliveryTime: '最快29分钟送达',
        deliveryType: '叮咚专送',
      },
    },
  ],
})

export default checkoutAddressDeliveryDef
