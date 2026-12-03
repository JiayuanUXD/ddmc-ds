import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { serviceCenterHeaderBlock } from './index.js'

const TOOLS = [
  { id: 'refund', label: '售后/退款', icon: 'Refund' as const },
  { id: 'urge', label: '催单', icon: 'Bell' as const },
  { id: 'modify', label: '修改订单信息', icon: 'Edit 2' as const, badge: '改时间/备注' },
  { id: 'invoice', label: '发票服务', icon: 'Receipt' as const },
  { id: 'proof', label: '凭证提交', icon: 'Document 2 edit' as const },
  { id: 'area', label: '配送范围', icon: 'Location' as const },
  { id: 'vip', label: '绿卡会员', icon: 'Vip' as const },
  { id: 'points', label: '我的积分', icon: 'RPoint' as const },
]

export const demos: Demo[] = [
  {
    name: 'regular',
    label: '普通用户',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'regular',
          greeting: 'Hi, 油焖大侠炒青菜',
          subtitle: '叮咚客服为您服务',
          mascotImage: placeholderImage('叮咚客服', 144, 144),
          tools: TOOLS,
        }),
        demoBlockContext('service-center-header-regular'),
      ),
  },
  {
    name: 'member',
    label: '绿卡会员',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'member',
          greeting: 'Hi, 油焖大侠炒青菜',
          subtitle: '叮咚客服为您服务',
          mascotImage: placeholderImage('绿卡客服', 144, 144),
          tools: TOOLS,
        }),
        demoBlockContext('service-center-header-member'),
      ),
  },
]
