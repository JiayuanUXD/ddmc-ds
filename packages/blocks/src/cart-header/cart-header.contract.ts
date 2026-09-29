import { z } from 'zod'
import { blockDef } from '../define.js'

export const cartHeaderProps = z.object({
  siteName: z.string().meta({ label: '站点名称', description: '当前配送站点，如“长宁站”' }),
  deliveryNotice: z.string().meta({ label: '配送时效', description: '如“最快29分钟送达”' }),
  freeShippingThreshold: z.number().meta({ label: '免运费门槛', description: '元，如 39' }),
  currentAmount: z.number().meta({ label: '当前已选金额', description: '元，如 28.5' }),
  notice: z.string().meta({ label: '运费提示文案', description: '如“还差 10.5 元免配送费”' }),
  extraTip: z.string().optional().meta({ label: '附加说明', description: '如“自营生鲜满39元免基础运费”' }),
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
  ],
})

export default cartHeaderDef
