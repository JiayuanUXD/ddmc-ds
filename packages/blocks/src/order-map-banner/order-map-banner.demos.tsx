import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { orderMapBannerBlock } from './index.js'
import { orderMapBannerDef } from './order-map-banner.contract.js'

const defaultProps = orderMapBannerDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '配送中地图展开',
    render: () => orderMapBannerBlock.render(orderMapBannerBlock.props.parse(defaultProps), demoBlockContext('order-map-banner-1')),
  },
]
