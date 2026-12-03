import { z } from 'zod'
import { blockDef } from '../define.js'

export const orderMapBannerProps = z.object({
  distanceText: z.string().default('距您1.9km').meta({ label: '距离文案' }),
  etaText: z.string().default('约1小时30分钟送达').meta({ label: '预计送达文案' }),
  stationLabel: z.string().default('唐镇前置仓').meta({ label: '站点名称' }),
  destinationLabel: z.string().default('鑫智汇科技产业园').meta({ label: '收货地名称' }),
})

export const orderMapBannerDef = blockDef({
  name: 'OrderMapBanner',
  label: '订单配送地图展开区',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情配送中地图展开态的顶部实时配送地图区，展示前置仓、骑手实时距您距离与预计送达气泡',
  source: 'packages/blocks/src/order-map-banner',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:176057' },
  props: orderMapBannerProps,
  slots: ['content'],
  events: [
    { name: 'locatePress', label: '点击重新定位' },
  ],
  variants: [
    {
      name: 'default',
      label: '配送中地图展开',
      props: {
        distanceText: '距您1.9km',
        etaText: '约1小时30分钟送达',
        stationLabel: '唐镇前置仓',
        destinationLabel: '鑫智汇科技产业园',
      },
    },
  ],
})

export default orderMapBannerDef
